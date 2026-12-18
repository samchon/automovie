import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPreparedFallAt } from "../../flight/IPreparedFallAt";
import { prepareFallAt } from "../../flight/prepareFallAt";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanFallPart } from "../../prepared-tracks/prepareHumanFallPart";

/**
 * A fall's path prepared once at its exit second, with its measures and its
 * placement on a later window.
 *
 * The path is {@link prepareFlightFall}'s (`prepareFallAt`), read from the
 * posture beneath at `start`. Placing it lays that same path with the window's
 * cues and posture keys (`prepareHumanFallPart`), so the drag response is not
 * prepared again.
 *
 * @param start The exit second on the action clock.
 */
export function prepareFlightFallPlacement(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
  start: number,
): IAutoMovieResult<
  IAutoMovieMotionHumanFlight.IPreparedFall,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  const fall: ReturnType<typeof prepareFallAt> = prepareFallAt(context, props, start);
  if (fall.value === null) return noHumanMotionValue(fall);
  if (!fall.success) return { ...fall, value: null };
  const { entry, path }: IPreparedFallAt = fall.value;
  const value: IAutoMovieMotionHumanFlight.IPreparedFall = {
    measure: path.measure,
    inflatedDuration:
      props.canopy === undefined || path.inflated === undefined
        ? 0
        : path.measure.land - path.inflated,
    place: <Instant extends string>(
      window: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
    ): IAutoMovieResult<
      IAutoMovieMotionHumanPreparedPart,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPreparedPart | null
    > => {
      const end: ReturnType<typeof readHumanValidation<number>> =
        readHumanValidation(context, (): number => window.phases.time(window.end));
      if (!end.success) return end;
      return withContactWarnings(
        prepareHumanFallPart(
          context,
          {
            phases: window.phases,
            ...(window.open === undefined ? {} : { open: window.open }),
            ...(window.keys === undefined ? {} : { keys: window.keys }),
          },
          { start, end: end.value },
          entry,
          path,
        ),
        end,
      );
    },
  };
  return fall.warnings === undefined
    ? { success: true, value }
    : { success: true, value, warnings: fall.warnings };
}
