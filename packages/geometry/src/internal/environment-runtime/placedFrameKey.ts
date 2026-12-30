import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Retain the previous composed frame on an exact match, including signed zero.
 * A passage key also describes its endpoints and stops and cannot identify a placement.
 */
export function placedFrameKey(
  frame: IAutoMovieRigidTransform,
  previous: IAutoMovieRigidTransform | string | undefined,
): IAutoMovieRigidTransform {
  if (!previous || typeof previous === "string") return frame;
  const { position, rotation } = frame;
  return Object.is(previous.position.x, position.x) &&
    Object.is(previous.position.y, position.y) &&
    Object.is(previous.position.z, position.z) &&
    Object.is(previous.rotation.x, rotation.x) &&
    Object.is(previous.rotation.y, rotation.y) &&
    Object.is(previous.rotation.z, rotation.z) &&
    Object.is(previous.rotation.w, rotation.w)
    ? previous
    : frame;
}
