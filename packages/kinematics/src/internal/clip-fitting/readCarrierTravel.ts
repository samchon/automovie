import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieClipMap } from "@automovie/interface";

import type { IClipLink } from "./IClipLink";
import { constantClipTrack } from "./constantClipTrack";
import { listTouchLinks } from "./listTouchLinks";
import { prepareTouchMotion } from "./prepareTouchMotion";

/**
 * Direct translation uses its native polynomial. For a child use the
 * velocity of its origin in world axes through the whole hierarchy. Read
 * the two source velocities separately, including the clamped tails.
 * Where a common velocity would spoil an interior piece, keep both
 * native velocities. Repeated ends still share their seam velocity.
 */
export function readCarrierTravel(
  map: IAutoMovieClipMap,
  links: readonly IClipLink[],
  duration: number,
  repeat: boolean,
  scale: number,
  distance: number,
) {
  const index = map.carrier === undefined ? 0 : links.findIndex(({ id }) => id === map.carrier);
  const link = links[index]!;
  const at = { position: AutoMovieGeometryVector3.create(0, 0, 0), rotation: AutoMovieGeometryQuaternion.identity() };
  const touch = { point: { link: index, at }, support: { link: -1, at } };
  const plan = link.parent >= 0 ? listTouchLinks(links, touch, false) : undefined;
  // The carrier's own rotation and scale do not move its origin.
  const pieces = plan && [...prepareTouchMotion({
    ...plan, links: plan.links.map((row, i) => i === plan.point ? { ...row, rotation: null, scale: null } : row),
  }, touch, duration)];
  const curved = plan?.links.some(({ rotation, scale }, i) => i !== plan.point &&
    [rotation, scale].some((row) => row && row.interpolation !== "step" && !constantClipTrack(row)));
  let unresolved = false;
  const track = link.translation;
  const firm = new Set<number>();
  const shared = new Map<number, Float64Array>();
  const incoming = new Map<number, Float64Array>();
  const zero = new Float64Array(3);
  const fixed = !pieces && (!track || track.interpolation === "step" || constantClipTrack(track));
  const world = (x: number, y: number, z: number) => {
    const v = AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(map.place.turn, AutoMovieGeometryVector3.create(x, y, z)), scale);
    return Float64Array.of(v.x, v.y, v.z);
  };
  const read = (time: number, side?: -1 | 1): Float64Array => {
    if (!side && shared.has(time)) return shared.get(time)!;
    if (pieces) {
      let lo = 0;
      let hi = pieces.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        const end = pieces[mid]!.end;
        if (end < time || (side !== -1 && end === time)) lo = mid + 1;
        else hi = mid;
      }
      const piece = pieces[lo];
      if (!piece) return zero;
      const row = piece.read(time, time);
      if (!row) {
        unresolved = true;
        return zero;
      }
      const mid = (i: number) => row[i]![0] / 2 + row[i]![1] / 2;
      return world(mid(1), mid(2), mid(3));
    }
    if (!track || fixed) return zero;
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
    return world(derivative(0), derivative(1), derivative(2));
  };
  if (!fixed) {
    // On a complete native clock the two derivatives are already stored
    // beside each value. Only interior queries need a segment search.
    const native = !pieces && !repeat && track?.interpolation === "cubicspline" &&
      track.times[0] === 0 && track.times.at(-1) === duration ? track : undefined;
    const knots = native ? [...native.times] : pieces ? [0, ...pieces.map((piece) => piece.end)]
      : [0, ...track!.times.filter((time) => time > 0 && time < duration), duration];
    const tangent = (base: number) =>
      world(native!.values[base]!, native!.values[base + 1]!, native!.values[base + 2]!);
    if (curved && pieces) for (const piece of pieces) {
      // Chord error is at most h/4 times the diameter of the
      // velocity enclosure. The endpoint Hermite correction costs
      // the same again, leaving half the budget for key reduction.
      const pending = [piece.end];
      let left = piece.start;
      let remaining = 2048;
      while (pending.length) {
        const right = pending.pop()!;
        const row = piece.read(left, right);
        const spread = (i: number) => row![i]![1] - row![i]![0];
        if (!row || (right - left) * scale * AutoMovieGeometryMath.hypot(spread(1), spread(2), spread(3)) > distance / 2) {
          const mid = left + (right - left) / 2;
          if (remaining-- > 0 && left < mid && mid < right) {
            firm.add(mid);
            pending.push(right, mid);
            continue;
          }
          unresolved = true;
        }
        left = right;
      }
    }
    const length = (v: Float64Array) => AutoMovieGeometryMath.hypot(v[0]!, v[1]!, v[2]!);
    for (const [i, t] of knots.entries()) {
      const before = native ? (i ? tangent(9 * i) : zero) : read(t === 0 && repeat ? duration : t, -1);
      const after = native ? (i + 1 < knots.length ? tangent(9 * i + 6) : zero)
        : read(t === duration && repeat ? 0 : t, 1);
      const chosen = !repeat && t === 0 ? after : !repeat && t === duration ? before :
        length(before) <= length(after) ? before : after;
      shared.set(t, chosen);
      for (const side of [-1, 1] as const) {
        const next = knots[i + side];
        if (next === undefined) continue;
        const source = side < 0 ? before : after;
        if (source === chosen) continue;
        const mismatch = AutoMovieGeometryMath.hypot(source[0]! - chosen[0]!, source[1]! - chosen[1]!, source[2]! - chosen[2]!);
        if (!mismatch) continue;
        // The absolute Hermite rate weights sum to h u(1-u) <= h/4.
        // Reserve the remaining distance budget for key reduction.
        const width = Math.abs(next - t);
        const limit = distance / mismatch;
        if (width <= limit) continue;
        firm.add(t);
        if (t > 0 && t < duration) {
          incoming.set(t, before);
          shared.set(t, after);
          break;
        }
        const guard = t + side * Math.min(width / 2, limit);
        if (guard === t || guard === next || Math.abs(guard - t) > 2 * limit) unresolved = true;
        else firm.add(guard);
      }
    }
  }
  return {
    read, firm, incoming, get unresolved() { return unresolved; },
  };
}
