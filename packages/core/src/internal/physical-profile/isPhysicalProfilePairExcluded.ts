import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

export function isPhysicalProfilePairExcluded(
  profile: IAutoMoviePhysicalProfile,
  a: string,
  b: string,
): boolean {
  /*
   * Shared self-contact exclusions for native filtering, goal fitting and audit.
   * Same owners, direct joint neighbours and declared overlapping pivot regions
   * cannot collide with themselves.
   */
  return (
    a === b ||
    profile.joints.some(
      (joint: IAutoMoviePhysicalJoint): boolean =>
        (joint.parent === a && joint.child === b) ||
        (joint.parent === b && joint.child === a),
    ) ||
    (profile.collisionExclusions?.some(
      (
        pair: NonNullable<
          IAutoMoviePhysicalProfile["collisionExclusions"]
        >[number],
      ): boolean =>
        (pair.a === a && pair.b === b) || (pair.a === b && pair.b === a),
    ) ??
      false)
  );
}
