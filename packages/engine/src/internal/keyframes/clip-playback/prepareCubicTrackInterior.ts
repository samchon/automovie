import { cubicHermiteValue } from "../../interpolation/interpolation/cubicHermiteValue";
import { normalizeTrackQuaternion } from "./normalizeTrackQuaternion";

/**
 * Prepare a glTF CUBICSPLINE track's reads strictly between its first and
 * last keys, over its flat `[inTangent, value, outTangent]` keys.
 *
 * A segment uses its left key's out-tangent and its right key's in-tangent,
 * scaled by its span in seconds. Rotations are renormalized, since
 * interpolated quaternions leave the unit sphere. Three.js likewise reads
 * both keys' values and tangents by stride offsets into one flat array
 * (55ac1a2, MIT, `examples/jsm/loaders/GLTFLoader.js`,
 * `GLTFCubicSplineInterpolant`).
 */
export function prepareCubicTrackInterior(
  values: readonly number[],
  width: number,
  times: readonly number[],
  spans: ArrayLike<number>,
  rotation: boolean,
): (t: number, segment: number) => number[] {
  const stride: number = 3 * width;
  return (t: number, segment: number): number[] => {
    const span: number = spans[segment]!;
    const u: number = (t - times[segment]!) / span;
    const left: number = segment * stride;
    const right: number = left + stride;
    const value: number[] = new Array(width);
    for (let c: number = 0; c < width; ++c)
      value[c] = cubicHermiteValue(
        values[left + width + c]!,
        values[left + 2 * width + c]!,
        values[right + width + c]!,
        values[right + c]!,
        span,
        u,
      );
    return rotation ? normalizeTrackQuaternion(value) : value;
  };
}
