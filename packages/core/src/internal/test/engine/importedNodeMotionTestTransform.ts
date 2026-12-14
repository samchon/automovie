import type { IAutoMovieTransform } from "@automovie/interface";


/**
 * Preserve the source rig's existing identity-rotation/unit-scale rest transform.
 */
export function importedNodeMotionTestTransform(
  x: number,
  y: number,
  z: number,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
