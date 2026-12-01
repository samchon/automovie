import { AutoMovieEngineHingedArmSwivel, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanTouchLaidRest } from "./humanTouchLaidRest";

/*
 * The elbow's place of an effector that meets its place end on (`reach`),
 * settled with the hand it carries: the hand runs from the elbow to the
 * place, and the elbow is where the arm bends for that hand, so each is
 * solved from the other until they agree.
 * Parameter body: The body.
 * Parameter posture: The entry posture.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter place: The region at the entry.
 * Parameter tangent: Which tangent.
 * Parameter elbow: Where the elbow lies: the place of least strain, or `level`
 * with the shoulder; least strain when absent.
 * Returns: The elbow's place, world: the lay's origin and the bend hint.
 * A `reach` refusal on `elbow` when the elbow still
 * moves by more than the solver resolves after the rounds a halving would
 * need.
 */
export function humanTouchLaidSettled(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  elbow: NonNullable<IAutoMovieMotionHumanTouch.ITouch["elbow"]> = "natural",
): IAutoMovieVector3 {
  let from: IAutoMovieVector3 | undefined;
  let hint: IAutoMovieVector3 = AutoMovieMotionHumanBend.hang(
    body,
    posture,
    side,
  );

  // Settled when the elbow moves less than the solver resolves it: its
  // swivel resolution (`AutoMovieEngineHingedArmSwivel.RESOLUTION`) swept on the upper
  // arm. Two elbows of one shoulder lie within two upper arms, so a
  // settling at least as fast as halving meets that within as many rounds
  // as halvings of two upper arms down to it; one still moving refuses.
  const tolerance: number =
    (body.measure.upperArm *
      AutoMovieEngineHingedArmSwivel.RESOLUTION *
      Math.PI) /
    180;
  const rounds: number =
    Math.ceil(Math.log2((2 * body.measure.upperArm) / tolerance)) + 1;
  let moved: number = Infinity;
  for (let round: number = 0; round < rounds && moved > tolerance; ++round) {
    const goal: IAutoMovieHumanLimbGoal = humanTouchLaidRest(
      body,
      posture,
      side,
      effector,
      place,
      tangent,
      hint,
      "reach",
      undefined,
      elbow,
      from,
    );
    const next: IAutoMovieVector3 = (
      elbow === "level"
        ? AutoMovieMotionHumanBend.level
        : AutoMovieMotionHumanBend.solve
    )({
      body,
      posture,
      side,
      point: goal.point,
      rotation: goal.rotation!,
      fallback: "hang",
    });
    // The line into the place runs from the elbow the arm takes for that
    // hand on this bend, so the hand laid on it continues the forearm.
    const taken: IAutoMovieVector3 = poseBones(
      body,
      resolveHumanPosture(body, {
        ...posture,
        limbs: { ...posture.limbs, [`${side}Arm`]: { ...goal, bend: next } },
      }).pose,
      undefined,
      new Set<AutoMovieHumanoidBone>([`${side}LowerArm`]),
    ).get(`${side}LowerArm`)!.worldPosition;
    moved = Math.max(
      AutoMovieEngineVector3.distance(next, hint),
      AutoMovieEngineVector3.distance(taken, from ?? hint),
    );
    hint = next;
    from = taken;
  }
  if (moved > tolerance)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "elbow",
      value: elbow,
      feasible: null,
      reason: `the ${side} elbow and the hand it carries end on did not settle: after ${rounds} rounds the elbow still moved ${(moved * 1000).toFixed(1)} mm`,
      fix: "lay the effector across the region instead of end on, or move the region nearer the shoulder",
    });
  return hint;
}
