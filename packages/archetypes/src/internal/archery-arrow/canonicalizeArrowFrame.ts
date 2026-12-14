import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * Canonicalize signed zeros on a rest contact frame so serialization and
 * equality comparisons never observe `-0`.
 *
 * @param frame The raw contact frame.
 * @returns An independent frame with every `-0` normalized to `+0`.
 */
export function canonicalizeArrowFrame(
  frame: IAutoMovieTransform,
): IAutoMovieTransform {
  return {
    translation: {
      x: frame.translation.x + 0,
      y: frame.translation.y + 0,
      z: frame.translation.z + 0,
    },
    rotation: {
      x: frame.rotation.x + 0,
      y: frame.rotation.y + 0,
      z: frame.rotation.z + 0,
      w: frame.rotation.w + 0,
    },
    scale: {
      x: frame.scale.x + 0,
      y: frame.scale.y + 0,
      z: frame.scale.z + 0,
    },
  };
}
