import type { AutoMovieCorePhysicalBalanceTypes } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IAnswerForceSpan } from "./measureAnswerForce";

/**
 * Hold a prepared answer to its stated outcome and read its instants.
 *
 * The push decides whether the feet absorb it, a step catches it or the body
 * falls; a stated outcome the push does not produce is refused rather than
 * played. A stepped answer publishes `tipped` halfway through its first swing
 * and `caught` at its first landing (`IAutoMovieMotionHumanForce.IRespond`).
 *
 * @param context The performer.
 * @param props The answer's outcome and fulcrum.
 * @param measured The prepared span.
 * @param path The operation's address.
 * @returns The instants in seconds after the push and the span's swings, or
 *   the outcome the push does not give.
 */
export function judgeAnswerForce(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanForce.IRespond, "outcome" | "over">,
  measured: IAnswerForceSpan,
  path: string,
): IAutoMovieResult<IAnswerForceJudged, IAutoMovieMotionError, null> {
  const { span, push } = measured;
  const refuse = (
    value: unknown,
    reason: string,
    fix: string,
  ): ReturnType<typeof refuseHumanMotion> =>
    refuseHumanMotion(
      {
        kind: "parameter",
        performer: context.subject,
        axis: `${path}.props.outcome`,
        value,
        reason,
        fix,
      },
      context.offset + push,
    );
  if (props.over !== undefined || props.outcome === "drawn")
    return refuse(
      props.outcome,
      "the compiler has no service yet for a body drawn along a pull or over a fulcrum",
      "answer a stated push with resist, absorb or step",
    );
  const fell: boolean = span.branches.some(
    (branch: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch): boolean =>
      branch.kind === "fall",
  );
  if (fell)
    return refuse(
      props.outcome,
      props.outcome === "fall"
        ? "the compiler has no service yet for the fall that follows the push"
        : "the push carries the capture point past every footstep one leg can reach, so the body falls",
      props.outcome === "fall"
        ? "answer a push the body catches"
        : "push more softly, or answer with a fall",
    );
  if (props.outcome === "fall")
    return refuse(
      props.outcome,
      "the push is caught, so the body does not fall",
      "push harder, or answer with step or absorb",
    );
  const swings: IAnswerForceSwing[] = [];
  for (const branch of span.branches)
    if (branch.kind === "trigger" && branch.bone !== undefined)
      swings.push({ bone: branch.bone, lift: branch.time, land: Number.NaN });
    else if (branch.kind === "touchdown" && branch.bone !== undefined) {
      const swing: IAnswerForceSwing | undefined = swings.find(
        (s: IAnswerForceSwing): boolean =>
          s.bone === branch.bone && Number.isNaN(s.land),
      );
      if (swing !== undefined) swing.land = branch.time;
    }
  if (props.outcome === "step" && swings.length === 0)
    return refuse(
      props.outcome,
      "the planted feet absorb the push without a step",
      "push harder, or answer with absorb",
    );
  if (props.outcome === "absorb" && swings.length !== 0)
    return refuse(
      props.outcome,
      "the push carries the capture point off the planted feet, so the body must step",
      "push more softly, or answer with step",
    );
  const first: IAnswerForceSwing | undefined = swings[0];
  return {
    success: true,
    value: {
      swings: swings.filter((s: IAnswerForceSwing): boolean => !Number.isNaN(s.land)),
      events:
        first === undefined || Number.isNaN(first.land)
          ? []
          : [
              { name: "tipped", time: (first.lift + first.land) / 2 - push },
              { name: "caught", time: first.land - push },
            ],
      seconds: span.end - push,
    },
  };
}

/** A judged answer. */
export interface IAnswerForceJudged {
  /** Each recovery swing, action seconds. */
  swings: IAnswerForceSwing[];

  /** Its instants, seconds after the push. */
  events: IAutoMovieMotionEvent[];

  /** Its length from the push until it settles, seconds. */
  seconds: number;
}

/** One foot's swing, action seconds. */
export interface IAnswerForceSwing {
  /** The swinging foot's bone. */
  bone: string;

  /** When it leaves the floor. */
  lift: number;

  /** When it lands. */
  land: number;
}
