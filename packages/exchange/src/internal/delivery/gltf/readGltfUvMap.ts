import type { IAutoMovieTextureReference } from "@automovie/interface";

import type { IGltfUvMap } from "./IGltfUvMap";

/**
 * Affine form of a texture transform, which turns first, then scales, then moves.
 *
 * Whole quarter turns are exact.
 */
export function readGltfUvMap(
  transform: IAutoMovieTextureReference.ITransform,
): IGltfUvMap {
  const { offset, scale, rotationDeg } = transform;
  const angle: number = (rotationDeg * Math.PI) / 180;
  const whole: boolean = Number.isInteger(rotationDeg / 90);
  const cos: number = whole ? Math.round(Math.cos(angle)) : Math.cos(angle);
  const sin: number = whole ? Math.round(Math.sin(angle)) : Math.sin(angle);
  return {
    uu: scale.x * cos,
    uv: scale.x * sin,
    vu: -scale.y * sin,
    vv: scale.y * cos,
    u0: offset.x,
    v0: offset.y,
  };
}
