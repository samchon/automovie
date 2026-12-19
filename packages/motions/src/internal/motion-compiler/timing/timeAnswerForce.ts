import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieResult,
} from "@automovie/interface";

import { preparePlantedHumanStance } from "../../foot-support/preparePlantedHumanStance";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { judgeAnswerForce } from "../physics/judgeAnswerForce";
import { measureAnswerForce } from "../physics/measureAnswerForce";
import { readAnswerPush } from "../physics/readAnswerPush";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time an answer to a push from the entered stance: from the action's start
 * through the push (`readAnswerPush`) until the body settles
 * (`prepareAnswerForce`), with `tipped` halfway through its first recovery
 * swing and `caught` at its first landing when it steps. A push that moves the
 * capture point less than the standing error is done as it lands, as IHMC's
 * `TransferToStandingState.isDone` is, so the answer ends where it lands.
 */
export function timeAnswerForce(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IRespond,
  axis: string,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  // The clock is not yet set, so the film's impulses are read from the start on.
  const landing: ReturnType<typeof readAnswerPush> = readAnswerPush(
    context,
    props,
    0,
    Number.POSITIVE_INFINITY,
    axis,
  );
  if (!landing.success) return landing;
  const at: number = landing.value.time;
  const measured: ReturnType<typeof measureAnswerForce> = measureAnswerForce(
    context,
    landing.value.impulse === undefined
      ? props
      : { ...props, impulse: landing.value.impulse },
    preparePlantedHumanStance(context)(context.entry.posture, at),
    at,
    axis,
  );
  if (!measured.success) return measured;
  const judged: ReturnType<typeof judgeAnswerForce> = judgeAnswerForce(
    context,
    props,
    measured.value,
    axis,
  );
  if (!judged.success) return withContactWarnings(judged, measured);
  return withContactWarnings(
    {
      success: true,
      value: {
        seconds: at + judged.value.seconds,
        events: judged.value.events.map((event) => ({
          ...event,
          time: event.time + at,
        })),
        uses: [],
      },
    },
    measured,
  );
}
