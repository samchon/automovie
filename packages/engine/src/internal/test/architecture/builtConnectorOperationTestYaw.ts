import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Construct a unit rotation about the world Y axis for the stated angle in
 * radians.
 */
export function builtConnectorOperationTestYaw(
  radians: number,
): IAutoMovieQuaternion {
  return {
    x: 0,
    y: Math.sin(radians / 2),
    z: 0,
    w: Math.cos(radians / 2),
  };
}
