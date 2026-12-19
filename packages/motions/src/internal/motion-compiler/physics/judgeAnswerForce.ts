import type { AutoMovieCorePhysicalBalanceTypes } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IAnswerForceSpan } from "./IAnswerForceSpan";
import type { IAnswerForceJudged } from "./IAnswerForceJudged";
import type { IAnswerForceSwing } from "./IAnswerForceSwing";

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
  // Each trigger lifts a foot, and the touchdown of that foot after it lands it.
  const lifted: ILifted[] = [];
  for (const branch of span.branches)
    if (branch.kind === "trigger" && branch.bone !== undefined)
      lifted.push({ bone: branch.bone, lift: branch.time });
    else if (branch.kind === "touchdown" && branch.bone !== undefined) {
      const swing: ILifted | undefined = lifted.find(
        (s: ILifted): boolean => s.bone === branch.bone && s.land === undefined,
      );
      if (swing !== undefined) swing.land = branch.time;
    }
  if (props.outcome === "step" && lifted.length === 0)
    return refuse(
      props.outcome,
      "the planted feet absorb the push without a step",
      "push harder, or answer with absorb",
    );
  if (props.outcome === "absorb" && lifted.length !== 0)
    return refuse(
      props.outcome,
      "the push carries the capture point off the planted feet, so the body must step",
      "push more softly, or answer with step",
    );
  const swings: IAnswerForceSwing[] = lifted.flatMap(
    ({ bone, lift, land }: ILifted): IAnswerForceSwing[] =>
      land === undefined ? [] : [{ bone, lift, land }],
  );
  const first: ILifted | undefined = lifted[0];
  return {
    success: true,
    value: {
      swings,
      events:
        first?.land === undefined
          ? []
          : [
              { name: "tipped", time: (first.lift + first.land) / 2 - push },
              { name: "caught", time: first.land - push },
            ],
      seconds: span.end - push,
    },
  };
}

/** A foot the span lifts, and where it has one, its landing. */
interface ILifted {
  bone: string;
  lift: number;
  land?: number;
}
