import type {
  AutoMovieHumanoidBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { WRITTEN } from "./human-settled-joints/WRITTEN";
import { idempotent } from "./human-settled-joints/idempotent";

/**
 * The body's joints whose range clamp gives a record it issued back bit for
 * bit, and that no writer of a resolved posture sets outside a clamp: a
 * displayed pose resolved from its posture alone holds, at these joints, the
 * clamp's own records, so its final clamp may keep them.
 *
 * `clampJointRom` clamps a box axis by `min`/`max`, which returns an angle in
 * its interval as it is, and an immobile axis to its zero; a swing cone whose
 * two anchors are zero (each axis's range holds zero, or the axis rests) writes
 * `0 + (v - 0) * t`, and `swingConeBlend` returns exactly 1 for a point inside
 * the cone, which a blended point is (the bracket's admitted end), so clamping
 * again gives `v` (a negative zero comes back positive, the same angle). A cone
 * anchored off zero and a swing-twist joint (projected again) are left out, and
 * so are the digits and the toes, which the digit fit and a foot contact's toe
 * edit write after the limbs.
 * Parameter skeleton: The body's rig, which the body reads this from once
 * (`IHumanBody.settled`).
 * Returns: Each such joint's bone.
 */
export function humanSettledJoints(
  skeleton: IAutoMovieSkeleton,
): readonly AutoMovieHumanoidBone[] {
  return (
    skeleton.bones
      // The clamp reads the first record of a name.
      .filter(
        (bone, i, all): boolean =>
          all.findIndex((other): boolean => other.bone === bone.bone) === i,
      )
      .filter(
        (bone): boolean => !WRITTEN.test(bone.bone) && idempotent(bone),
      )
      .map((bone): AutoMovieHumanoidBone => bone.bone)
  );
}
