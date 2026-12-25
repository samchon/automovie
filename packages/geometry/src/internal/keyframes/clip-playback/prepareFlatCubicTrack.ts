import { cubicHermiteValue } from "../../interpolation/interpolation/cubicHermiteValue";
import { normalizeTrackQuaternion } from "./normalizeTrackQuaternion";

/**
 * Prepare a glTF CUBICSPLINE track's reads between keys over its owned flat
 * `[inTangent, value, outTangent]` keys of `width` components, read at
 * segment `lo`'s `u`.
 *
 * A segment uses its left key's out-tangent and its right key's in-tangent,
 * scaled by its span in seconds. Rotations are renormalized, since
 * interpolated quaternions leave the unit sphere. Three.js likewise reads
 * both keys' values and tangents by stride offsets into one flat array
 * (7817146e973c, MIT, `examples/jsm/loaders/GLTFLoader.js`,
 * `GLTFCubicSplineInterpolant`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): reading a key's value and
 * tangents by offsets into one array
 */
export function prepareFlatCubicTrack(
  owned: readonly number[],
  spans: ArrayLike<number>,
  width: number,
  rotation: boolean,
): (u: number, lo: number) => number[] {
  const stride: number = 3 * width;
  return (u: number, lo: number): number[] => {
    const span: number = spans[lo]!;
    const left: number = lo * stride;
    const right: number = left + stride;
    const value: number[] = new Array(width);
    for (let c: number = 0; c < width; ++c)
      value[c] = cubicHermiteValue(
        owned[left + width + c]!,
        owned[left + 2 * width + c]!,
        owned[right + width + c]!,
        owned[right + c]!,
        span,
        u,
      );
    return rotation ? normalizeTrackQuaternion(value) : value;
  };
}
