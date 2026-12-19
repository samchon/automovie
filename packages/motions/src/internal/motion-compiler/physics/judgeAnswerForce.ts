import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  type AutoMovieCorePhysicalBalanceTypes,
} from "@automovie/core";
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
  ): ReturnType<typeof refuseHumanMotion> => {
    const feasible: IAutoMovieMotionError["feasible"] = readOutcomeRange(
      measured,
      props.outcome,
    );
    return refuseHumanMotion(
      {
        kind: "parameter",
        performer: context.subject,
        axis: `${path}.props.outcome`,
        value,
        ...(feasible === null ? {} : { feasible }),
        reason,
        fix,
      },
      context.offset + push,
    );
  };
  if (props.over !== undefined || props.outcome === "drawn")
    return refuse(
      props.outcome,
      "the compiler has no service yet for a body drawn along a pull or over a fulcrum",
      "answer a stated push with resist, absorb or step",
    );
  if (readOutcome(span) === "fall")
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
      "the push is caught, so the body does not fall; the compiler has no service yet for the fall a harder push gives",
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

/**
 * The range of the push, in its stated measure, over which the planted feet
 * absorb it, a step catches it, or the body falls: each boundary is the least
 * push of that direction the same span answers past it, searched to the
 * capture point's refinement (`AutoMovieCoreFilmTolerance.REFINEMENT` of the
 * capture point is `omega` times that in speed). None for another outcome, or
 * for a push of no level speed, which has no direction to grow along.
 *
 * No source finds this boundary in closed form. IHMC's
 * `OneStepCaptureRegionCalculator.calculateCaptureRegion`
 * (ihmc-open-robotics-software 4d2cfccb, Apache-2.0) gives the capture region
 * of one state in closed form, but not the push at which the outcome changes.
 * The span decides that boundary through its fall test, a capture-point error
 * threshold, a glitch filter and a reaction delay, then through the region
 * reachable at the trigger. Restating those here would make a second law of
 * the outcome, so the boundary is searched on the span itself: the push is
 * doubled until the body falls, and each boundary is then bisected.
 */
function readOutcomeRange(
  measured: IAnswerForceSpan,
  outcome: IAutoMovieMotionHumanForce.IRespond["outcome"],
): IAutoMovieMotionError["feasible"] {
  if (
    measured.speed === 0 ||
    (outcome !== "absorb" && outcome !== "step" && outcome !== "fall")
  )
    return null;
  const { spanAt, stated } = measured;
  const tolerance: number = AutoMovieCoreFilmTolerance.REFINEMENT * measured.omega;
  const absorbs = (speed: number): boolean =>
    readOutcome(spanAt(speed)) === "absorb";
  const caught = (speed: number): boolean =>
    readOutcome(spanAt(speed)) !== "fall";
  // A push past every push of the outcome asked, to bracket its last one.
  const within: (speed: number) => boolean =
    outcome === "absorb" ? absorbs : caught;
  let high: number = Math.max(measured.speed, tolerance);
  while (within(high)) high *= 2;
  // Both ends are included, so each is a push the span answers with the
  // outcome asked: the side of each bracket that gives it.
  const edge = (
    holds: (speed: number) => boolean,
    end: "lower" | "upper",
  ): number =>
    AutoMovieCoreMath.bracketedBisection(holds, 0, high, tolerance, end);
  const [minimum, maximum]: readonly [number, number | null] =
    outcome === "absorb"
      ? [0, edge(absorbs, "lower")]
      : outcome === "step"
        ? [edge(absorbs, "upper"), edge(caught, "lower")]
        : [edge(caught, "upper"), null];
  return {
    kind: "range",
    minimum: minimum * stated.per,
    maximum: maximum === null ? null : maximum * stated.per,
    unit: stated.unit,
  };
}

/** What a span does with the body: absorbs the push, steps, or falls. */
function readOutcome(
  span: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanResult,
): "absorb" | "step" | "fall" {
  if (
    span.branches.some(
      (branch: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch): boolean =>
        branch.kind === "fall",
    )
  )
    return "fall";
  return span.branches.some(
    (branch: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch): boolean =>
      branch.kind === "trigger",
  )
    ? "step"
    : "absorb";
}

/** A foot the span lifts, and where it has one, its landing. */
interface ILifted {
  bone: string;
  lift: number;
  land?: number;
}
