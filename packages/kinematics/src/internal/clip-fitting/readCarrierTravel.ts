import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieClipMap } from "@automovie/interface";

import type { IClipLink } from "./IClipLink";
import { constantClipTrack } from "./constantClipTrack";
import { findClipLink } from "./findClipLink";

/**
 * A root carrier's translation goes through a constant linear map. Read
 * the two source velocities separately, including the clamped tails.
 * Playback has only one velocity at a knot. Keep the slower side there
 * and confine the difference to a short piece on the other side.
 */
export function readCarrierTravel(
  map: IAutoMovieClipMap,
  links: readonly IClipLink[],
  duration: number,
  repeat: boolean,
  scale: number,
  distance: number,
) {
  const link = links[map.carrier === undefined ? 0 : findClipLink(links, map.carrier)]!;
  if (link.parent >= 0) return undefined;
  const track = link.translation;
  const firm = new Set<number>();
  const shared = new Map<number, Float64Array>();
  const zero = new Float64Array(3);
  const fixed = !track || track.interpolation === "step" || constantClipTrack(track);
  const read = (time: number, side?: -1 | 1): Float64Array => {
    if (!track || fixed) return zero;
    if (!side && shared.has(time)) return shared.get(time)!;
    const { times, values, interpolation } = track;
    let low = 0;
    let high = times.length;
    while (low < high) {
      const i = (low + high) >>> 1;
      if (times[i]! < time || (side !== -1 && times[i] === time)) low = i + 1;
      else high = i;
    }
    if (low === 0 || low === times.length) return zero;
    const key = low - 1;
    const span = times[low]! - times[key]!;
    const u = (time - times[key]!) / span;
    const derivative = (axis: number): number => {
      if (interpolation === "linear") {
        const i = 3 * key + axis;
        return (values[i + 3]! - values[i]!) / span;
      }
      const i = 9 * key + axis;
      const delta = values[i + 12]! - values[i + 3]!;
      return (6 * u * (1 - u) * delta) / span +
        (1 - u) * (1 - 3 * u) * values[i + 6]! + u * (3 * u - 2) * values[i + 9]!;
    };
    const v = V.scale(Q.rotateVector(map.place.turn, V.create(derivative(0), derivative(1), derivative(2))), scale);
    return Float64Array.of(v.x, v.y, v.z);
  };
  let unresolved = false;
  if (!fixed && track) {
    const knots = [0, ...track.times.filter((time) => time > 0 && time < duration), duration];
    const length = (v: Float64Array) => M.hypot(v[0]!, v[1]!, v[2]!);
    for (const [i, t] of knots.entries()) {
      const before = read(t === 0 && repeat ? duration : t, -1);
      const after = read(t === duration && repeat ? 0 : t, 1);
      const chosen = !repeat && t === 0 ? after : !repeat && t === duration ? before :
        length(before) <= length(after) ? before : after;
      shared.set(t, chosen);
      for (const side of [-1, 1] as const) {
        const next = knots[i + side];
        if (next === undefined) continue;
        const source = side < 0 ? before : after;
        const mismatch = length(source.map((v, axis) => v - chosen[axis]!));
        if (!mismatch) continue;
        // The absolute Hermite rate weights sum to h u(1-u) <= h/4.
        // Reserve the remaining distance budget for key reduction.
        firm.add(t);
        const width = Math.abs(next - t);
        const limit = distance / mismatch;
        if (width <= limit) {
          firm.add(next);
          continue;
        }
        const guard = t + side * Math.min(width / 2, limit);
        if (guard === t || guard === next || Math.abs(guard - t) > 2 * limit) unresolved = true;
        else firm.add(guard);
      }
    }
  }
  return { read, firm, unresolved, step: track?.interpolation === "step" };
}
