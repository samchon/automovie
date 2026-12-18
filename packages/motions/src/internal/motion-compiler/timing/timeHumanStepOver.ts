import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStepOver,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IClock } from "../../foot-support/step-over-path/IClock";
import { measure } from "../../foot-support/step-over-path/measure";
import { measureStart } from "../../foot-support/step-over-path/measureStart";
import { resolveHumanDominance } from "../../human-performance-reading/resolveHumanDominance";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { readObstacle } from "../../prepared-tracks/prepare-step-over/readObstacle";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time the two swings over an obstacle this body can step over from its entry. */
export function timeHumanStepOver(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanPartStepOver["props"], "obstacle" | "lead">,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const obstacle: ReturnType<typeof readObstacle> = readObstacle(
    context,
    props.obstacle,
  );
  if (!obstacle.success) return obstacle;
  const lead: AutoMovieHumanSide =
    props.lead ?? (context.dominance ?? resolveHumanDominance({})).foot;
  const started: ReturnType<typeof measureStart> = measureStart(
    context,
    obstacle.value,
    lead,
  );
  if (!started.success) return withContactWarnings(started, obstacle);
  const { duration, leading, trailing }: IClock = measure(
    context.body.measure.hipHeight,
    context.tempo ?? 1,
  );
  return withContactWarnings(
    {
      ...started,
      value: {
        seconds: duration,
        events: [
          { name: "leadToeOff", time: leading.start },
          { name: "leadContact", time: leading.end },
          { name: "trailToeOff", time: trailing.start },
          { name: "trailContact", time: trailing.end },
        ],
        uses: [],
      },
    },
    obstacle,
  );
}
