import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFirstContactContinuousPose,
  IAutoMovieProjectileFirstContactShapePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Admit the earlier untagged spellings once at the boundary; the tagged modes
 * pass through. An untagged reader function is the opaque sampled mode, as on
 * master. An untagged continuous pose is recognized by its `at` reader rather
 * than by a `bound` member, so a fixed pose that carries an unrelated
 * `bound: undefined` stays static.
 */
export function shapeProjectileShapeColliderPose(
  input: IAutoMovieProjectileFirstContact.IShapePoseInput,
): IAutoMovieProjectileFirstContactShapePose {
  if ("type" in input) return input;
  if (typeof input === "function") return { type: "sampled", at: input };
  if ("at" in input) {
    const source: IAutoMovieProjectileFirstContactContinuousPose = input;
    return {
      type: "certified",
      at: (t: number): IAutoMovieRigidTransform => source.at(t),
      bound: (
        start: number,
        end: number,
      ): IAutoMovieProjectileFirstContact.IMotionBound | undefined =>
        source.bound(start, end),
    };
  }
  return { type: "static", pose: input };
}
