import type { IAutoMovieTrack } from "@automovie/interface";

import { prepareLerpChannelValues } from "../../animation-channels/lerpChannelValues";
import { prepareSlerpChannelValues } from "../../animation-channels/prepareSlerpChannelValues";
import { channelIsRotation } from "../../scene-graph/resolve/channelIsRotation";
import type { IPreparedTrackClock } from "./IPreparedTrackClock";
import { prepareCubicHermiteTrackSegment } from "./prepareCubicHermiteTrackSegment";

/**
 * Prepare one track's sampling at an already-normalized `time`. Splits on
 * interpolation mode: `step` holds the left key, `linear` lerps (slerp for
 * rotations), and `cubicspline` evaluates the glTF cubic Hermite spline from
 * the keyframes' tangents.
 *
 * The reader takes the segment its shared clock finds at `time`; a track of
 * two keys or fewer has no clock and reads segment 0.
 */
export function prepareTrack(
  track: IAutoMovieTrack,
  clock: IPreparedTrackClock | undefined,
): (time: number, segment: number) => number[] {
  const { values, interpolation, channel }: IAutoMovieTrack = track;
  const times: readonly number[] = clock?.times ?? track.times.slice();
  const stride: number = values.length / times.length;

  if (interpolation === "step") {
    // Three.js DiscreteInterpolant reads the held key by its flat stride
    // (7817146e973c, MIT, src/math/interpolants/DiscreteInterpolant.js).
    const ownedValues: readonly number[] = values.slice();
    const last: number = times.length - 1;
    if (last === 0) return (): number[] => ownedValues.slice();
    const spans: readonly number[] | Float64Array =
      clock?.spans ?? [times[1]! - times[0]!];
    const firstTime: number = times[0]!;
    const lastTime: number = times[last]!;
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
      return ownedValues.slice(offset, offset + stride);
    };
  }

  const cubic: boolean = interpolation === "cubicspline";
  // Stored stride per keyframe; cubicspline stores in-tangent/value/out-tangent.
  const width: number = cubic ? stride / 3 : stride;
  const rotation: boolean = channelIsRotation(channel);

  // For cubicspline the value sits between the two tangents, offset by `width`.
  const keys: number[][] = times.map((_time: number, index: number): number[] => {
    const base: number = index * stride + (cubic ? width : 0);
    return values.slice(base, base + width);
  });
  if (keys.length === 1) return (): number[] => keys[0]!.slice();
  const segments: ((t: number) => number[])[] = times
    .slice(0, -1)
    .map((start: number, lo: number): ((t: number) => number[]) => {
      const hi: number = lo + 1;
      const span: number = times[hi]! - start;
      const interpolate: (u: number) => number[] = cubic
        ? prepareCubicHermiteTrackSegment(values, rotation, lo, hi, span, width, stride)
        : rotation
          ? prepareSlerpChannelValues(keys[lo]!, keys[hi]!)
          : prepareLerpChannelValues(keys[lo]!, keys[hi]!);
      return (t: number): number[] => interpolate((t - start) / span);
    });
  const last: number = times.length - 1;
  return (t: number, segment: number): number[] => {
    if (t <= times[0]!) return keys[0]!.slice();
    if (t >= times[last]!) return keys[last]!.slice();
    return segments[clock === undefined ? 0 : segment]!(t);
  };
}
