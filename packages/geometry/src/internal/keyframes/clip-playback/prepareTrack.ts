import type { IAutoMovieTrack } from "@automovie/interface";

import { channelIsRotation } from "../../scene-graph/resolve/channelIsRotation";
import type { IPreparedTrackClock } from "./IPreparedTrackClock";
import { prepareFlatCubicTrack } from "./prepareFlatCubicTrack";
import { prepareFlatLinearTrack } from "./prepareFlatLinearTrack";
import { prepareSlerpTrackSegments } from "./prepareSlerpTrackSegments";

/**
 * Prepare one track's sampling at an already-normalized `time`. Splits on
 * interpolation mode: `step` holds the left key, `linear` lerps (slerp for
 * rotations), and `cubicspline` evaluates the glTF cubic Hermite spline from
 * the keyframes' tangents.
 *
 * The reader takes the segment its shared clock finds at `time`; a track of
 * two keys or fewer has no clock and reads segment 0.
 * Read stored keys directly for linear and cubic tracks. Interpolating a
 * segment at its endpoint can lose a value or flip a quaternion's sign.
 *
 * The track owns one flat copy of its values and reads every key by stride
 * and offset, as Three.js's interpolants do (7817146e973c, MIT,
 * `src/math/Interpolant.js`, `copySampleValue_`). Between keys it evaluates
 * segment `lo` from flat per-segment data, as SciPy's `PPoly` evaluates flat
 * interval coefficients after one interval lookup (e29dcb6, BSD-3-Clause,
 * `scipy/interpolate/_ppoly.pyx`, `evaluate`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): reading a key by stride
 * and offset
 * @reference [SciPy](https://github.com/scipy/scipy): the flat coefficients of an
 * interval
 * @see https://github.com/KhronosGroup/glTF/blob/f6925ecaa292418b810369de31949e898e81a467/specification/2.0/Specification.adoc#animations-interpolations
 */
export function prepareTrack(
  track: IAutoMovieTrack,
  clock: IPreparedTrackClock | undefined,
): (time: number, segment: number) => number[] {
  const { values, interpolation, channel }: IAutoMovieTrack = track;
  const times: readonly number[] = clock?.times ?? track.times.slice();
  const stride: number = values.length / times.length;
  const owned: readonly number[] = values.slice();
  const last: number = times.length - 1;
  const firstTime: number = times[0]!;
  const lastTime: number = times[last]!;
  const spans: ArrayLike<number> =
    clock?.spans ?? (last === 0 ? [] : [times[1]! - firstTime]);

  if (interpolation === "step") {
    if (last === 0) return (): number[] => owned.slice();
    return (t: number, segment: number): number[] => {
      let key: number;
      if (t <= firstTime) key = 0;
      else if (t >= lastTime) key = last;
      else {
        const lo: number = clock === undefined ? 0 : segment;
        // The preceding interval owns an exact interior key. Keep the
        // normalized time comparison, including its binary64 rounding (#1054).
        const local: number = (t - times[lo]!) / spans[lo]!;
        key = local >= 1 ? lo + 1 : lo;
      }
      const offset: number = key * stride;
      return owned.slice(offset, offset + stride);
    };
  }

  const cubic: boolean = interpolation === "cubicspline";
  // Stored stride per keyframe; cubicspline stores in-tangent/value/out-tangent.
  const width: number = cubic ? stride / 3 : stride;
  // For cubicspline the value sits between the two tangents, offset by `width`.
  const valueOffset: number = cubic ? width : 0;
  const key: (index: number) => number[] = (index: number): number[] => {
    const base: number = index * stride + valueOffset;
    const value: number[] = new Array(width);
    for (let c: number = 0; c < width; ++c) value[c] = owned[base + c]!;
    return value;
  };
  if (last === 0) return (): number[] => key(0);
  const rotation: boolean = channelIsRotation(channel);
  const interior: (u: number, lo: number) => number[] = cubic
    ? prepareFlatCubicTrack(owned, spans, width, rotation)
    : rotation
      ? prepareSlerpTrackSegments(key, last)
      : prepareFlatLinearTrack(owned, last, width);
  return (t: number, segment: number): number[] => {
    if (t <= firstTime) return key(0);
    if (t >= lastTime) return key(last);
    const lo: number = clock === undefined ? 0 : segment;
    if (t === times[lo + 1]!) return key(lo + 1);
    return interior((t - times[lo]!) / spans[lo]!, lo);
  };
}
