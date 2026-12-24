import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCard } from "./IHumanHairCard";
import type { IHumanHairGroup } from "./IHumanHairGroup";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Lay one strip over every group of hairs.
 *
 * The middle is the leading hair. The width starts across the head, is
 * carried down with the least turn and follows the widest spread of the hairs,
 * with a pull toward lying flat on the head. The strip is as wide as 95 of 100
 * hairs, tilts with them, arches away from the head and rises by the sag of its
 * chord over the skull. Rows go where the strip errs most, over all strips
 * together, until the vertices are spent.
 *
 * Every strip has three rails.
 *
 * @reference Humanoit src/hair-studio/locks/frames.js at ab8ca9cf (MIT) and cards.js,
 *   ported. It gives two rails to a narrow strip and crosses two strips over a
 *   round lock, whose edges show without the loose hairs that it draws over them.
 *
 * @param strands Hair of the cut.
 * @param groups Groups to cover.
 * @param centre Middle of the head, figure metres.
 * @param vertices Vertices of all strips, at most.
 */
export function layHumanHairCards(
  strands: IHumanHairStrands,
  groups: readonly IHumanHairGroup[],
  centre: AutoMovieVector3Tuple,
  vertices: number,
): IHumanHairCard[] {
  const drafts: IDraft[] = groups.map((group: IHumanHairGroup): IDraft => lay(strands, group, centre));
  let left: number = vertices - drafts.length * COLUMNS * 2;
  const candidates: { readonly draft: IDraft; readonly at: number; readonly error: number }[] = drafts
    .flatMap((draft: IDraft) => rank(draft).map(({ at, error }) => ({
      draft, at, error: error * Math.sqrt(draft.group.members.length),
    })))
    .sort((a, b): number => b.error - a.error);
  for (const { draft, at } of candidates) {
    if (left < COLUMNS) break;
    draft.rows.push(at);
    left -= COLUMNS;
  }
  for (const { rows } of drafts) rows.sort((a: number, b: number): number => a - b);
  return drafts;
}

/** A strip whose rows are still being chosen. */
interface IDraft extends IHumanHairCard {
  readonly rows: number[];
}

/** Rows between the ends in the order that repairs the strip best. */
function rank({ rails, along, columns }: IDraft): { readonly at: number; readonly error: number }[] {
  const out: { at: number; error: number }[] = [];
  const size: number = 3 * columns;
  function divide(low: number, high: number, bound: number): void {
    if (high <= low + 1) return;
    let error: number = -1;
    let at: number = low + 1;
    for (let j: number = low + 1; j < high; ++j) {
      const t: number = (along[j]! - along[low]!) / (along[high]! - along[low]! || 1);
      for (let rail: number = 0; rail < size; rail += 3) {
        let sum: number = 0;
        for (let i: number = rail; i < rail + 3; ++i)
          sum += (rails[j * size + i]! - rails[low * size + i]! * (1 - t) - rails[high * size + i]! * t) ** 2;
        if (sum > error) { error = sum; at = j; }
      }
    }
    const own: number = Math.min(bound, error);
    out.push({ at, error: own });
    divide(low, at, own);
    divide(at, high, own);
  }
  divide(0, along.length - 1, Infinity);
  return out;
}

function lay(
  { points, positions }: IHumanHairStrands,
  group: IHumanHairGroup,
  centre: AutoMovieVector3Tuple,
): IDraft {
  const { leader, members }: IHumanHairGroup = group;
  const n: number = points;
  const last: number = n - 1;
  const middle: Float64Array = positions.slice(3 * n * leader, 3 * n * (leader + 1));
  const frame: IFrame = turn(middle, centre);
  orient();

  // The members in the strip's own frame: across, out and along.
  const arc: Float64Array = new Float64Array(n);
  for (let j: number = 1; j < n; ++j)
    arc[j] = arc[j - 1]! + Math.max(1e-7, Math.hypot(
      middle[3 * j]! - middle[3 * j - 3]!, middle[3 * j + 1]! - middle[3 * j - 2]!, middle[3 * j + 2]! - middle[3 * j - 1]!,
    ));
  const local: Float64Array = new Float64Array(3 * n * members.length);
  let head: number = 0;
  let tail: number = arc[last]!;
  members.forEach((hair: number, m: number): void => {
    for (let j: number = 0; j < n; ++j) {
      const at: number = 3 * (n * m + j);
      const [x, y, s]: AutoMovieVector3Tuple = offset(hair, j);
      local[at] = x;
      local[at + 1] = y;
      local[at + 2] = arc[j]! + s;
    }
    head = Math.min(head, local[3 * n * m + 2]!);
    tail = Math.max(tail, local[3 * (n * m + last) + 2]!);
  });
  const length: number = tail - head;

  // Middle and half size across and out, of all hairs but the strays.
  const mid: Float64Array = new Float64Array(2 * n);
  const half: Float64Array = new Float64Array(2 * n);
  {
    const low: Float64Array = new Float64Array(2 * n);
    const high: Float64Array = new Float64Array(2 * n);
    const column: Float64Array = new Float64Array(members.length);
    for (let j: number = 0; j < n; ++j)
      for (let axis: number = 0; axis < 2; ++axis) {
        for (let m: number = 0; m < members.length; ++m) column[m] = local[3 * (n * m + j) + axis]!;
        const core: number = Float64Array.from(column, Math.abs).sort()[Math.ceil(0.95 * members.length) - 1]!;
        const limit: number = members.length >= 20 ? 1.22 * (core + 0.00005) + 0.0009 : Infinity;
        low[2 * j + axis] = Math.max(-limit, column.reduce((a: number, b: number): number => Math.min(a, b)));
        high[2 * j + axis] = Math.min(limit, column.reduce((a: number, b: number): number => Math.max(a, b)));
      }
    for (let j: number = 0; j < n; ++j)
      for (let axis: number = 0; axis < 2; ++axis) {
        const at: number = 2 * j + axis;
        const before: number = j === 0 ? at : at - 2;
        const after: number = j === last ? at : at + 2;
        const lo: number = (low[before]! + 2 * low[at]! + low[after]!) / 4;
        const hi: number = (high[before]! + 2 * high[at]! + high[after]!) / 4;
        mid[at] = (lo + hi) / 2;
        half[at] = Math.max(hi - mid[at]!, 0.87 * (high[at]! - mid[at]!), 0.87 * (mid[at]! - low[at]!)) + 0.00036;
      }
  }
  const stretch: Float64Array = new Float64Array(n);
  const along: Float64Array = new Float64Array(n);
  for (let j: number = 0; j < n; ++j) {
    const t: number = arc[j]! / arc[last]!;
    stretch[j] = head * (1 - t) ** 2 * (1 - t) ** 2 + (tail - arc[last]!) * t ** 2 * t ** 2;
    along[j] = (arc[j]! + stretch[j]! - head) / length;
  }
  along[0] = 0;
  along[last] = 1;

  // Rails. The crown of the arch looks away from the head all along the strip.
  const rails: Float64Array = new Float64Array(3 * n * COLUMNS);
  for (let j: number = 0; j < n; ++j) {
    let sx: number = 0;
    let sy: number = 0;
    let xx: number = 0;
    let xy: number = 0;
    for (let m: number = 0; m < members.length; ++m) {
      const at: number = 3 * (n * m + j);
      const x: number = clamp((local[at]! - mid[2 * j]!) / half[2 * j]!, 1);
      const y: number = clamp((local[at + 1]! - mid[2 * j + 1]!) / half[2 * j + 1]!, 1);
      sx += x;
      sy += y;
      xx += x * x;
      xy += x * y;
    }
    const count: number = members.length;
    const tilt: number = clamp((xy - sx * sy / count) / (xx - sx * sx / count + 0.12 * count), 0.55);
    const bias: number = clamp(0.72 * (sy - tilt * sx) / count, 0.42);
    for (let column: number = 0; column < COLUMNS; ++column) {
      const across: number = column - 1;
      const depth: number = clamp(0.84 * (column === 1 ? 0.73 : -0.45) + bias + across * tilt, 0.9);
      const x: number = mid[2 * j]! + across * half[2 * j]!;
      const y: number = mid[2 * j + 1]! + depth * half[2 * j + 1]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        const at: number = 3 * j + axis;
        rails[3 * (COLUMNS * j + column) + axis] = middle[at]! + x * frame.across[at]! + y * frame.out[at]! + stretch[j]! * frame.down[at]!;
      }
    }
  }
  fair();
  lift();
  const paths: Float64Array = project();
  let width: number = 0;
  for (let j: number = 0; j < n; ++j) width = Math.max(width, 2 * half[2 * j]!);
  return { group, columns: COLUMNS, rails, along, rows: [0, last], paths, length, width };

  /** A station of a hair from the leader's, across, out and along. */
  function offset(hair: number, j: number): AutoMovieVector3Tuple {
    const at: number = 3 * (n * hair + j);
    const x: number = positions[at]! - middle[3 * j]!;
    const y: number = positions[at + 1]! - middle[3 * j + 1]!;
    const z: number = positions[at + 2]! - middle[3 * j + 2]!;
    const dot = (axis: Float64Array): number => x * axis[3 * j]! + y * axis[3 * j + 1]! + z * axis[3 * j + 2]!;
    return [dot(frame.across), dot(frame.out), dot(frame.down)];
  }

  /**
   * Roll the frame to the widest spread of the hairs. Doubled angles make the
   * line insensitive to its sign, and a station turns at most 0.32 radians.
   */
  function orient(): void {
    const cosines: Float64Array = new Float64Array(n);
    const sines: Float64Array = new Float64Array(n);
    const facing = (axis: Float64Array, j: number): number => {
      const [x, y, z]: AutoMovieVector3Tuple = outward(middle, 3 * j, centre);
      return axis[3 * j]! * x + axis[3 * j + 1]! * y + axis[3 * j + 2]! * z;
    };
    for (let j: number = 0; j < n; ++j) {
      let xx: number = 0;
      let xy: number = 0;
      let yy: number = 0;
      for (const hair of members) {
        const [x, y]: AutoMovieVector3Tuple = offset(hair, j);
        xx += x * x;
        xy += x * y;
        yy += y * y;
      }
      const x: number = facing(frame.out, j);
      const y: number = -facing(frame.across, j);
      const scale: number = 1 / (xx + yy + members.length * 1e-6);
      cosines[j] = (xx - yy) * scale + 0.32 * (x * x - y * y);
      sines[j] = 2 * (xy * scale + 0.32 * x * y);
    }
    const rolls: Float64Array = new Float64Array(n);
    let roll: number = 0;
    let side: number = 0;
    for (let j: number = 0; j < n; ++j) {
      const before: number = Math.max(0, j - 1);
      const after: number = Math.min(last, j + 1);
      const x: number = cosines[before]! + 2 * cosines[j]! + cosines[after]!;
      const y: number = sines[before]! + 2 * sines[j]! + sines[after]!;
      if (x * x + y * y > 1e-6) {
        const wanted: number = Math.atan2(y, x) / 2;
        const step: number = wanted + Math.round((roll - wanted) / Math.PI) * Math.PI - roll;
        roll += j === 0 ? step : clamp(step, 0.32);
      }
      rolls[j] = roll;
      side += facing(frame.out, j) * Math.cos(roll) - facing(frame.across, j) * Math.sin(roll);
    }
    for (let j: number = 0; j < n; ++j) {
      const angle: number = rolls[j]! + (side < 0 ? Math.PI : 0);
      const c: number = Math.cos(angle);
      const s: number = Math.sin(angle);
      for (let at: number = 3 * j; at < 3 * j + 3; ++at) {
        const x: number = frame.across[at]!;
        const y: number = frame.out[at]!;
        frame.across[at] = c * x + s * y;
        frame.out[at] = c * y - s * x;
      }
    }
  }

  /** Smooth each rail's distance from the middle, which a stray would pull. */
  function fair(): void {
    const before: Float64Array = rails.slice();
    const size: number = 3 * COLUMNS;
    for (let j: number = 1; j < last; ++j) {
      const t: number = (along[j]! - along[j - 1]!) / (along[j + 1]! - along[j - 1]! || 1);
      for (let i: number = 0; i < size; ++i) {
        const at: number = 3 * j + i % 3;
        const low: number = before[(j - 1) * size + i]! - middle[at - 3]!;
        const high: number = before[(j + 1) * size + i]! - middle[at + 3]!;
        rails[j * size + i]! += 0.34 * (low + (high - low) * t - before[j * size + i]! + middle[at]!);
      }
    }
  }

  /** Raise the rails over the skull by the sag of the chord between them. */
  function lift(): void {
    for (let j: number = 1; j < last; ++j) {
      const x: number = middle[3 * j]! - centre[0];
      const y: number = middle[3 * j + 1]! - centre[1];
      const z: number = middle[3 * j + 2]! - centre[2];
      const r: number = Math.hypot(x, y, z);
      if (r >= 0.125 || r < 0.07) continue;
      const chord: number = half[2 * j]!;
      const rise: number = Math.min(0.0025, chord * chord / (8 * r)) * Math.min(1, (0.125 - r) / 0.015, j / 2) / r;
      for (let column: number = 0; column < COLUMNS; ++column) {
        const at: number = 3 * (COLUMNS * j + column);
        rails[at]! += rise * x;
        rails[at + 1]! += rise * y;
        rails[at + 2]! += rise * z;
      }
    }
  }

  /** Put every hair on the strip as it was laid. */
  function project(): Float64Array {
    const out: Float64Array = new Float64Array(local.length);
    for (let m: number = 0; m < members.length; ++m) {
      const first: number = 3 * n * m;
      const begin: number = Math.min(0.999, Math.max(0, (local[first + 2]! - head) / length));
      const end: number = Math.min(1, Math.max(begin + 0.0005, (local[first + 3 * last + 2]! - head) / length));
      let place: number = begin - 1e-5;
      let row: number = 1;
      for (let j: number = 0; j < n; ++j) {
        const at: number = first + 3 * j;
        // A hair keeps its order along the strip, at most four stations off.
        const low: number = begin + (end - begin) * along[Math.max(0, j - 4)]!;
        const high: number = begin + (end - begin) * along[Math.min(last, j + 4)]!;
        place = Math.min(
          end - (last - j) * 1e-5,
          Math.max(place + 1e-5, Math.min(high, Math.max(low, (local[at + 2]! - head) / length))),
        );
        while (row < last && place > along[row]!) ++row;
        const t: number = Math.min(1, Math.max(0, (place - along[row - 1]!) / (along[row]! - along[row - 1]! || 1)));
        let dot: number = 0;
        let square: number = 0;
        for (let axis: number = 0; axis < 3; ++axis) {
          const rail = (column: number): number => {
            const from: number = rails[3 * (COLUMNS * (row - 1) + column) + axis]!;
            return from + t * (rails[3 * (COLUMNS * row + column) + axis]! - from);
          };
          const wing: number = (rail(2) - rail(0)) / 2;
          dot += (positions[3 * (n * members[m]! + j) + axis]! - rail(0) - wing) * wing;
          square += wing * wing;
        }
        out[at] = dot / Math.max(1e-12, square);
        out[at + 1] = place;
        out[at + 2] = local[at + 1]!;
      }
    }
    return out;
  }
}

/** Unit axes at every station of a hair, three numbers each. */
interface IFrame {
  readonly across: Float64Array;
  readonly out: Float64Array;
  readonly down: Float64Array;
}

/** Carry the width of a strip down its middle with the least turn. */
function turn(middle: Float64Array, centre: AutoMovieVector3Tuple): IFrame {
  const size: number = middle.length;
  const across: Float64Array = new Float64Array(size);
  const out: Float64Array = new Float64Array(size);
  const down: Float64Array = new Float64Array(size);
  let before: AutoMovieVector3Tuple | null = null;
  let width: AutoMovieVector3Tuple = [0, 0, 0];
  for (let at: number = 0; at < size; at += 3) {
    const step = (from: number, to: number): AutoMovieVector3Tuple | null => {
      if (from < 0 || to >= size) return null;
      const x: number = middle[to]! - middle[from]!;
      const y: number = middle[to + 1]! - middle[from + 1]!;
      const z: number = middle[to + 2]! - middle[from + 2]!;
      const norm: number = Math.hypot(x, y, z);
      return norm === 0 ? null : [x / norm, y / norm, z / norm];
    };
    const a: AutoMovieVector3Tuple | null = step(at - 3, at);
    const b: AutoMovieVector3Tuple | null = step(at, at + 3);
    const tangent: AutoMovieVector3Tuple = unit(
      (a?.[0] ?? 0) + (b?.[0] ?? 0), (a?.[1] ?? 0) + (b?.[1] ?? 0), (a?.[2] ?? 0) + (b?.[2] ?? 0),
    ) ?? b ?? before ?? [0, -1, 0];
    const [tx, ty, tz]: AutoMovieVector3Tuple = tangent;
    if (before === null) {
      const [x, y, z]: AutoMovieVector3Tuple = outward(middle, at, centre);
      width = [y * tz - z * ty, z * tx - x * tz, x * ty - y * tx];
      if (Math.hypot(...width) < 1e-6) width = Math.abs(tz) < 0.9 ? [-ty, tx, 0] : [tz, 0, -tx];
    } else {
      const d: number = 1 + before[0] * tx + before[1] * ty + before[2] * tz;
      if (d > 1e-6) {
        const turned: number = -(width[0] * tx + width[1] * ty + width[2] * tz) / d;
        width = [
          width[0] + turned * (before[0] + tx), width[1] + turned * (before[1] + ty), width[2] + turned * (before[2] + tz),
        ];
      }
    }
    const lean: number = width[0] * tx + width[1] * ty + width[2] * tz;
    width = unit(width[0] - lean * tx, width[1] - lean * ty, width[2] - lean * tz) ?? width;
    across.set(width, at);
    down.set([tx, ty, tz], at);
    out.set([ty * width[2] - tz * width[1], tz * width[0] - tx * width[2], tx * width[1] - ty * width[0]], at);
    before = [tx, ty, tz];
  }
  return { across, out, down };
}

/** Direction out of the head, which goes on below the eyes as a cylinder. */
function outward(points: Float64Array, at: number, centre: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return unit(points[at]! - centre[0], Math.max(0, points[at + 1]! - centre[1]), points[at + 2]! - centre[2]) ?? [0, 1, 0];
}

function unit(x: number, y: number, z: number): AutoMovieVector3Tuple | null {
  const norm: number = Math.hypot(x, y, z);
  return norm < 1e-9 ? null : [x / norm, y / norm, z / norm];
}

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/** Rails of a strip. */
const COLUMNS: number = 3;
