import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Read a resolved bone's world frame.
 *
 * @param bone The bone's world position and rotation, as a resolved skeleton
 *   reports them.
 * @returns The bone's frame; its position and rotation are the bone's own
 *   records, not copies.
 */
export function bone(
  bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
): IAutoMovieRigidTransform {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}
