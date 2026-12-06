import { prepareCubicHermiteValue } from "../../interpolation/interpolation/prepareCubicHermiteValue";
import { normalizeTrackQuaternion } from "./normalizeTrackQuaternion";

/**
 * GlTF cubic-spline (Hermite) evaluation between keyframes `lo` and `hi`. Each
 * keyframe stores `[inTangent, value, outTangent]`; the spline uses `lo`'s
 * out-tangent and `hi`'s in-tangent, scaled by the segment's `span`. Rotation
 * results are renormalized (interpolated quaternions drift off the unit
 * sphere).
 */
export function prepareCubicHermiteTrackSegment(
  values: readonly number[],
  rotation: boolean,
  lo: number,
  hi: number,
  span: number,
  width: number,
  stride: number,
): (u: number) => number[] {
  const read: ((u: number) => number)[] = new Array(width);
  for (let c: number = 0; c < width; ++c) {
    const vLo: number = values[lo * stride + width + c]!;
    const bLo: number = values[lo * stride + 2 * width + c]!;
    const vHi: number = values[hi * stride + width + c]!;
    const aHi: number = values[hi * stride + c]!;
    read[c] = prepareCubicHermiteValue(vLo, bLo, vHi, aHi, span);
  }
  return rotation
    ? (u: number): number[] =>
        normalizeTrackQuaternion(read.map((part: (u: number) => number): number => part(u)))
    : (u: number): number[] =>
        read.map((part: (u: number) => number): number => part(u));
}
