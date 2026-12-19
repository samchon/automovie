import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieCorePhysicalIcpPlanner } from "@automovie/core";

import { preparePlantedHumanStance } from "../../foot-support/preparePlantedHumanStance";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { judgeAnswerForce } from "../physics/judgeAnswerForce";
import { measureAnswerForce } from "../physics/measureAnswerForce";
import { readAnswerPush } from "../physics/readAnswerPush";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time an answer to a push from the entered stance: from the action's start
 * through the push (`readAnswerPush`) until the body settles
 * (`prepareAnswerForce`), with `tipped` halfway through its first recovery
 * swing and `caught` at its first landing when it steps. A push the body has
 * settled from as it lands leaves the answer no length and is refused with the
 * least push that does not.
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
  if (judged.value.seconds <= 0) {
    // Pushed from rest, the span's one error is the capture point's jump, the
    // level speed over omega, and within `maxErrorToStanding` it has settled
    // as the push lands.
    const least: number =
      AutoMovieCorePhysicalIcpPlanner.defaults().maxErrorToStanding *
      measured.value.omega;
    const impulse: boolean = landing.value.impulse !== undefined || props.impulse !== undefined;
    return withContactWarnings(
      refuseHumanMotion(
        {
          kind: "parameter",
          performer: context.subject,
          axis: `${axis}.props.${impulse ? "impulse" : "push.speed"}`,
          value: impulse ? (landing.value.impulse ?? props.impulse) : props.push!.speed,
          reason:
            "the level push moves the capture point no farther than the standing error the response settles within, so an answer timed by its settling has no length",
          fix: "push harder, or time the answer by the clock",
          feasible: {
            kind: "range",
            minimum: impulse ? least * context.body.massModel.mass : least,
            maximum: null,
            open: "minimum",
            unit: impulse ? "N s" : "m/s",
          },
        },
        context.offset + at,
      ),
      measured,
    );
  }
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
