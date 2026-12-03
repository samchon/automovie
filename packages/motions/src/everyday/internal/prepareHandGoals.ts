import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";

/*
 * Arm goals that put hand surfaces on their points, the contact first and the
 * hand's turn as close as the arm allows.
 *
 * A hand goal names a surface, a point and a hand rotation. Each wrist is
 * placed for the asked rotation and the surface is declared as the goal's
 * contact (`humanArmTargetGoal`), so where the arm cannot turn the
 * hand as asked the posture resolver re-aims the wrist until the surface stays
 * on its point and the rotation gives way.
 * Parameter body: The body.
 * Parameter sides: The moving hands.
 * Returns: For the posture the arms are added to and one target per moving
 * hand, in the hands' order (a target's `curl` is not read here), the posture
 * with the arm goals set.
 */
export function prepareHandGoals(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
): (
  posture: IAutoMovieMotionHumanPosture,
  requests: readonly IAutoMovieMotionHumanArmTarget.ISided[],
) => IAutoMovieMotionHumanPosture {
  // Each moving hand's arm.
  const arms: readonly `${AutoMovieHumanSide}Arm`[] = sides.map(
    (side: AutoMovieHumanSide): `${AutoMovieHumanSide}Arm` => `${side}Arm`,
  );
  const goals: readonly ReturnType<typeof prepareHumanArmTargetGoal>[] =
    sides.map(
      (side: AutoMovieHumanSide): ReturnType<typeof prepareHumanArmTargetGoal> =>
        prepareHumanArmTargetGoal(body, side),
    );
  return (
    posture: IAutoMovieMotionHumanPosture,
    requests: readonly IAutoMovieMotionHumanArmTarget.ISided[],
  ): IAutoMovieMotionHumanPosture => {
    if (requests.length === 0) return posture;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const [k, r] of requests.entries())
      limbs[arms[k]!] = goals[k]!(r);
    return { ...posture, limbs };
  };
}
