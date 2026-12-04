import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBendLower,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangle } from "../../audit/internal/AutoMovieMotionHumanAuditTangle";
import { prepareBendLowerLower } from "../../internal/bend-lowering/prepareBendLowerLower";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * How deep a solved key folds the trunk into the thighs, metres beyond the rest
 * pose as the tangle audit reads it: the trunk's segments above the pelvis
 * against the thighs, on the key at its full depth. A lowering whose key is
 * also its display (the pick-up's) refuses a fold past the audit's skin and
 * lowers into a squat instead, the knees and hips lowering the trunk rather
 * than the lumbar spine folding it on (Kingma et al. 2010, J Biomech 43:1440).
 * Parameter body: The body.
 * Returns: For the standing posture lowered, the frontal inclination the key
 * takes, degrees, and the solved lowering, metres, 0 when the trunk clears the
 * thighs.
 */
export function prepareBendLowerFold(
  body: IAutoMovieMotionHumanBody,
): (
  upright: IAutoMovieMotionHumanPosture,
  lateral: number,
  solved: IAutoMovieMotionHumanBendLower.ISolved,
) => number {
  const lowers: Record<
    IAutoMovieMotionHumanBendLower.ISolved["strategy"],
    ReturnType<typeof prepareBendLowerLower>
  > = {
    stoop: prepareBendLowerLower(body, "stoop"),
    semiSquat: prepareBendLowerLower(body, "semiSquat"),
    squat: prepareBendLowerLower(body, "squat"),
  };
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const tangle: ReturnType<typeof AutoMovieMotionHumanAuditTangle.preparePose> =
    AutoMovieMotionHumanAuditTangle.preparePose(body);
  return (
    upright: IAutoMovieMotionHumanPosture,
    lateral: number,
    solved: IAutoMovieMotionHumanBendLower.ISolved,
  ): number => {
    if (solved.pitch <= 0) return 0;
    const key: IAutoMovieMotionHumanPosture = lowers[solved.strategy](
      upright,
      solved.pitch,
      1,
      solved.lean * Math.sin((solved.pitch * Math.PI) / 180),
      lateral,
    );
    let deepest: number = 0;
    for (const pair of tangle(posed(resolve(key).pose)))
      if (
        (TRUNK[pair.a] === true && THIGH[pair.b] === true) ||
        (TRUNK[pair.b] === true && THIGH[pair.a] === true)
      )
        deepest = Math.max(deepest, pair.depth);
    return deepest;
  };
}

/*
 * The trunk's segments a lowering folds onto the thighs: those above the
 * pelvis, which shares the hip joints with the thighs and so overlaps them by
 * its build.
 */
const TRUNK: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  spine: true,
  chest: true,
  upperChest: true,
};

/*
 * Both thighs, the bones whose roots are the hip joints.
 */
const THIGH: Readonly<Partial<Record<AutoMovieHumanoidBone, true>>> = {
  leftUpperLeg: true,
  rightUpperLeg: true,
};
