import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IGltfTextureTransform } from "./IGltfTextureTransform";
import type { IGltfUvMap } from "./IGltfUvMap";

/**
 * Writes a map as KHR_texture_transform, or returns `null` if that form cannot hold it.
 *
 * The extension scales before it turns, so the images of the two axes stay at a right
 * angle. A source that turns first and then scales its axes unequally shears them.
 *
 * The matrix of the extension is `[[c sx, s sy], [-s sx, c sy]]`. Its overview states
 * the opposite sign of `s`, against its own example and text. The Khronos sample
 * renderer and Three.js r187 follow the example, and so does this function.
 *
 * @reference [glTF KHR_texture_transform](https://github.com/KhronosGroup/glTF): texture UV transform matrix
 * @reference [glTF Sample Renderer](https://github.com/KhronosGroup/glTF-Sample-Renderer): texture transform matrix sign convention
 */
export function splitGltfUvMap(map: IGltfUvMap): IGltfTextureTransform | null {
  const { uu, uv, vu, vv, u0, v0 } = map;
  const straight: boolean = uv === 0 && vu === 0;
  const first: number = AutoMovieGeometryMath.hypot(uu, vu);
  const second: number = AutoMovieGeometryMath.hypot(uv, vv);
  // An angle below the last place of a binary32 number is not a shear.
  if (Math.abs(uu * uv + vu * vv) > (1 /
    (1 <<
    24)) * first * second)
    return null;
  const scale: [number, number] = straight
    ? [uu, vv]
    : [first, Math.sign(uu * vv - uv * vu) * second];
  // A reader takes the numbers in binary32, where they must stay finite and a
  // factor must not vanish.
  const readable: boolean =
    scale.every((value: number): boolean => Math.fround(value) !== 0) &&
    [u0, v0, ...scale].every(
      (value: number): boolean => Math.abs(Math.fround(value)) < Infinity,
    );
  if (!readable) return null;
  return straight
    ? { offset: [u0, v0], scale }
    : {
        offset: [u0, v0],
        rotation: AutoMovieGeometryMath.atan2(-vu, uu),
        scale,
      };
}
