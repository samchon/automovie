import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairGroup } from "./IHumanHairGroup";
import type { IHumanHairLockCard } from "./IHumanHairLockCard";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Lay strips over every lock of hair.
 *
 * The middle is the leading hair. The width starts across the head, is carried down
 * with the least turn and follows the widest spread of the hairs, with a pull toward
 * lying flat on the head. The strip is as wide as 95 of 100 hairs, with a clear shoulder
 * beside them. A lock whose outline a flat strip misses gets an arched one, and a round
 * lock two that cross. A strip tilts with its hairs, arches away from the head and rises
 * by the sag of its chord over the skull. Rows go where a strip errs most, over all
 * strips together, until the vertices are spent.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the frames of its locks
 *   and the fit of its cards, with the numbers of its portrait
 *
 * @param strands Hair of the cut.
 * @param groups Locks to cover.
 * @param centre Middle of the head, figure metres.
 * @param vertices Vertices of all strips, at most.
 */
export function layHumanHairCards(
  strands: IHumanHairStrands,
  groups: readonly IHumanHairGroup[],
  centre: AutoMovieVector3Tuple,
  vertices: number,
): IHumanHairLockCard[] {
  const least: number = Math.min(ROWS, strands.points);
  const allowance: number = vertices / groups.length;
  const drafts: IDraft[] = [];
  const candidates: { readonly draft: IDraft; readonly at: number; readonly error: number }[] = [];
  let left: number = vertices;
  for (const group of groups) {
    const lock: ILock = frame(strands, group, centre);
    let shapes: readonly IShape[] = shape(lock, centre, allowance);
    if (
      least * shapes.reduce((sum: number, { columns }: IShape): number => sum + columns, 0) >
      allowance
    )
      shapes = [{ deep: shapes[0]!.deep, columns: 2 }];
    for (const { deep, columns } of shapes) {
      const draft: IDraft = lay(lock, centre, deep, columns, shapes.length > 1);
      drafts.push(draft);
      left -= least * columns;
      const weight: number = Math.sqrt(group.members.length) / columns;
      for (const { at, error } of rank(draft))
        if (draft.rows.length < least) draft.rows.push(at);
        else candidates.push({ draft, at, error: error * weight });
    }
  }
  candidates.sort((a, b): number => b.error - a.error);
  for (const { draft, at, error } of candidates) {
    if (left < 2 || error < 1e-9) break;
    if (left < draft.columns) continue;
    draft.rows.push(at);
    left -= draft.columns;
  }
  for (const { rows } of drafts)
    rows.sort((a: number, b: number): number => a - b);
  return drafts;
}

/** A strip whose rows are still being chosen. */
interface IDraft extends IHumanHairLockCard {
  readonly rows: number[];
}

/** What a strip of a lock spans. */
interface IShape {
  readonly deep: boolean;
  readonly columns: number;
}

/** One lock measured in the frame of its leader. */
interface ILock extends Pick<
  IHumanHairLockCard,
  "along" | "group" | "halves" | "length" | "paths"
> {
  /** The leading hair, figure metres. */
  readonly middle: Float64Array;
  readonly frame: IFrame;

  /** Middle of the hairs across and out of the frame at every station, metres. */
  readonly mid: Float64Array;

  /** How far a station is moved along to meet the first root and the last tip, metres. */
  readonly stretch: Float64Array;
  readonly curled: boolean;
}

/** Unit axes at every station of a hair, three numbers each. */
interface IFrame {
  readonly across: Float64Array;
  readonly out: Float64Array;
  readonly down: Float64Array;
}

/** Rows between the ends in the order that repairs the strip best. */
function rank(
  { rails, along, columns }: IDraft,
): { readonly at: number; readonly error: number }[] {
  const out: { at: number; error: number }[] = [];
  const size: number = 3 * columns;
  function divide(low: number, high: number, bound: number): void {
    if (high <= low + 1) return;
    let error: number = -1;
    let at: number = low + 1;
    let off: number = Infinity;
    for (let j: number = low + 1; j < high; ++j) {
      const t: number = (along[j]! -
        along[low]!) /
        (along[high]! - along[low]! ||
        1);
      for (let rail: number = 0; rail < size; rail += 3) {
        // A straight lock needs rows too, or it could not bend with its hair.
        const spacing: number = Math.max(0, (j - low) * (high - j) - 4) / 5;
        let sum: number = 1e-6 * (spacing * spacing);
        for (let i: number = rail; i < rail + 3; ++i) {
          const delta: number = rails[j * size +
            i]! -
            rails[low * size +
            i]! * (1 -
            t) -
            rails[high * size +
            i]! * t;
          sum += delta * delta;
        }
        if (sum > error || sum === error && Math.abs(t - 0.5) < off) {
          error =
          sum;
          at =
          j;
          off =
          Math.abs(t - 0.5);
        }
      }
    }
    const own: number = Math.min(bound, error);
    out.push({ at, error: own });
    divide(low, at, own);
    divide(at, high, own);
  }
  divide(0, along.length - 1, Infinity);
  return out.sort((a, b): number => b.error - a.error);
}

/** Measure the hairs of a lock in the frame of its leader. */
function frame(
  { points, positions }: IHumanHairStrands,
  group: IHumanHairGroup,
  centre: AutoMovieVector3Tuple,
): ILock {
  const { leader, members }: IHumanHairGroup = group;
  const n: number = points;
  const last: number = n - 1;
  const middle: Float64Array = positions.slice(
    3 * n * leader,
    3 * n * (leader + 1),
  );
  const axes: IFrame = turn(middle, centre);
  orient();

  const arc: Float64Array = new Float64Array(n);
  for (let j: number = 1; j < n; ++j)
    arc[j] = arc[j - 1]! + Math.max(1e-7, AutoMovieGeometryMath.hypot(
      middle[3 * j]! - middle[3 * j - 3]!, middle[3 * j + 1]! - middle[3 * j - 2]!, middle[3 * j + 2]! - middle[3 * j - 1]!,
    ));
  const paths: Float64Array = new Float64Array(3 * n * members.length);
  let head: number = 0;
  let tail: number = arc[last]!;
  members.forEach((hair: number, m: number): void => {
    for (let j: number = 0; j < n; ++j) {
      const at: number = 3 * (n * m + j);
      const [x, y, s]: AutoMovieVector3Tuple = offset(hair, j);
      paths[at] = x;
      paths[at + 1] = y;
      paths[at + 2] = arc[j]! + s;
    }
    head = Math.min(head, paths[3 * n * m + 2]!);
    tail = Math.max(tail, paths[3 * (n * m + last) + 2]!);
  });
  const length: number = tail - head;

  // Middle and half size across and out, of all hairs but the strays.
  const mid: Float64Array = new Float64Array(2 * n);
  const halves: Float64Array = new Float64Array(2 * n);
  const low: Float64Array = new Float64Array(2 * n);
  const high: Float64Array = new Float64Array(2 * n);
  const column: Float64Array = new Float64Array(members.length);
  for (let j: number = 0; j < n; ++j)
    for (let axis: number = 0; axis < 2; ++axis) {
      for (let m: number = 0; m < members.length; ++m)
        column[m] = paths[3 * (n * m +
        j) +
        axis]!;
      const core: number = Float64Array.from(column, Math.abs).sort()[Math.ceil(0.95 * members.length) -
        1]!;
      const limit: number = members.length >= 20
        ? 1.22 * (core + 0.00005) + 0.0009
        : Infinity;
      low[2 * j +
        axis] =
        Math.max(-limit, column.reduce((
        a: number,
        b: number,
      ): number => Math.min(a, b)));
      high[2 * j +
        axis] =
        Math.min(limit, column.reduce((
        a: number,
        b: number,
      ): number => Math.max(a, b)));
    }
  for (let j: number = 0; j < n; ++j)
    for (let axis: number = 0; axis < 2; ++axis) {
      const at: number = 2 * j + axis;
      const before: number = j === 0 ? at : at - 2;
      const after: number = j === last ? at : at + 2;
      const lo: number = (low[before]! + 2 * low[at]! + low[after]!) / 4;
      const hi: number = (high[before]! + 2 * high[at]! + high[after]!) / 4;
      mid[at] = (lo + hi) / 2;
      const span: number = Math.max(
        hi - mid[at]!,
        0.87 * (high[at]! - mid[at]!),
        0.87 * (mid[at]! - low[at]!),
      );
      halves[at] = span + 0.00036 + Math.min(0.0016, 0.105 * span);
    }

  const stretch: Float64Array = new Float64Array(n);
  const along: Float64Array = new Float64Array(n);
  for (let j: number = 0; j < n; ++j) {
    const t: number = arc[j]! / arc[last]!;
    const startWeight: number = (1 - t) * (1 - t);
    const endWeight: number = t * t;
    stretch[j] =
      head * (startWeight *
      startWeight) + (tail -
      arc[last]!) * (endWeight *
      endWeight);
    along[j] = (arc[j]! + stretch[j]! - head) / length;
  }
  along[0] = 0;
  along[last] = 1;
  for (let m: number = 0; m < members.length; ++m) {
    const first: number = 3 * n * m;
    const begin: number = Math.min(
      0.999,
      Math.max(0, (paths[first + 2]! - head) / length),
    );
    const end: number = Math.min(
      1,
      Math.max(begin + 0.0005, (paths[first + 3 * last + 2]! - head) / length),
    );
    let place: number = begin - 1e-5;
    for (let j: number = 0; j < n; ++j) {
      const at: number = first + 3 * j;
      paths[at] = (paths[at]! - mid[2 * j]!) / halves[2 * j]!;
      paths[at + 1] = (paths[at + 1]! - mid[2 * j + 1]!) / halves[2 * j + 1]!;
      // A hair keeps its order along the strip, at most four stations off.
      const from: number = begin + (end - begin) * along[Math.max(0, j - 4)]!;
      const to: number = begin + (end - begin) * along[Math.min(last, j + 4)]!;
      place = Math.min(
        end - (last - j) * 1e-5,
        Math.max(place + 1e-5, Math.min(to, Math.max(from, (paths[at + 2]! - head) / length))),
      );
      paths[at + 2] = place;
    }
  }
  return {
    group,
    middle,
    frame: axes,
    mid,
    halves,
    stretch,
    along,
    paths,
    length,
    curled: isCurled(axes.down, middle, arc[last]!),
  };

  /** A station of a hair from the leader's, across, out and along. */
  function offset(hair: number, j: number): AutoMovieVector3Tuple {
    const at: number = 3 * (n * hair + j);
    const x: number = positions[at]! - middle[3 * j]!;
    const y: number = positions[at + 1]! - middle[3 * j + 1]!;
    const z: number = positions[at + 2]! - middle[3 * j + 2]!;
    const dot = (axis: Float64Array): number => x * axis[3 *
      j]! +
      y * axis[3 * j +
      1]! +
      z * axis[3 * j +
      2]!;
    return [dot(axes.across), dot(axes.out), dot(axes.down)];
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
      const x: number = facing(axes.out, j);
      const y: number = -facing(axes.across, j);
      const scale: number = 1 / (xx + yy + members.length * 1e-6);
      cosines[j] = (xx - yy) * scale + 0.32 * (x * x - y * y);
      sines[j] = 2 * (xy * scale + 0.32 * x * y);
    }
    /** Cosine and sine of the roll at each station. */
    const rolls: Float64Array = new Float64Array(2 * n);
    let roll: number = 0;
    let side: number = 0;
    for (let j: number = 0; j < n; ++j) {
      const before: number = Math.max(0, j - 1);
      const after: number = Math.min(last, j + 1);
      const x: number = cosines[before]! + 2 * cosines[j]! + cosines[after]!;
      const y: number = sines[before]! + 2 * sines[j]! + sines[after]!;
      if (x * x + y * y > 1e-6) {
        const wanted: number = AutoMovieGeometryMath.atan2(y, x) / 2;
        const step: number = wanted + Math.round((roll - wanted) / Math.PI) * Math.PI -
          roll;
        roll += j === 0 ? step : clamp(step, 0.32);
      }
      rolls[2 * j] = AutoMovieGeometryMath.cos(roll);
      rolls[2 * j + 1] = AutoMovieGeometryMath.sin(roll);
      side +=
        facing(axes.out, j) * rolls[2 *
        j]! - facing(axes.across, j) * rolls[2 * j +
        1]!;
    }
    // Half a turn more where the strip would face into the head.
    const way: number = side < 0 ? -1 : 1;
    for (let j: number = 0; j < n; ++j) {
      const c: number = way * rolls[2 * j]!;
      const s: number = way * rolls[2 * j + 1]!;
      for (let at: number = 3 * j; at < 3 * j + 3; ++at) {
        const x: number = axes.across[at]!;
        const y: number = axes.out[at]!;
        axes.across[at] = c * x + s * y;
        axes.out[at] = c * y - s * x;
      }
    }
  }
}

/**
 * Whether a hair winds about its own way and does not only sweep over the head. The
 * first third is the sweep, and shorter hair than 7 cm has no turn to count.
 */
function isCurled(
  down: Float64Array,
  middle: Float64Array,
  length: number,
): boolean {
  if (length < 0.07) return false;
  const last: number = down.length / 3 - 1;
  const first: number = Math.round(8 / 23 * last);
  const smooth = (j: number): AutoMovieVector3Tuple => {
    const next: number = Math.min(last, j + 1);
    const at = (axis: number): number =>
      down[3 * Math.max(0, j - 1) +
        axis]! +
        2 * down[3 * j +
        axis]! +
        down[3 * next +
        axis]!;
    return unit(at(0), at(1), at(2)) ?? [0, -1, 0];
  };
  const axis: AutoMovieVector3Tuple = unit(
    middle[3 * last]! - middle[3 * first]!, middle[3 * last + 1]! - middle[3 * first + 1]!,
    middle[3 * last + 2]! - middle[3 * first + 2]!,
  ) ?? [0, -1, 0];
  let before: AutoMovieVector3Tuple = smooth(first);
  let turned: number = 0;
  let spin: number = 0;
  for (let j: number = first + 1; j <= last; ++j) {
    const now: AutoMovieVector3Tuple = smooth(j);
    const cross: AutoMovieVector3Tuple = [
      before[1] * now[2] - before[2] * now[1],
      before[2] * now[0] - before[0] * now[2],
      before[0] * now[1] - before[1] * now[0],
    ];
    turned +=
      AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(...cross), before[0] * now[0] + before[1] * now[1] + before[2] * now[2]);
    spin += cross[0] * axis[0] + cross[1] * axis[1] + cross[2] * axis[2];
    before = now;
  }
  return turned > 3.8 && Math.abs(spin) > 1.6;
}

/** Choose the strips whose outline from four sides comes nearest to that of the hairs. */
function shape(
  { group: { members }, curled, halves, middle, paths }: ILock, centre: AutoMovieVector3Tuple, allowance: number,
): readonly IShape[] {
  const n: number = halves.length / 2;
  const sum: number[] = [0, 0];
  halves.forEach((value: number, i: number): void => {
    sum[i % 2]! += value;
  });
  const major: number = sum[0]! >= sum[1]! ? 0 : 1;
  const deep: boolean = major === 1;
  if (allowance < 18 || members.length < 3) return [{ deep, columns: 2 }];
  const meanWidth: number = sum[major]! / n;
  const penalty: number = meanWidth * meanWidth * 30 / Math.min(allowance, 60) *
    (curled ? 0.042 : 0.092) *
    0.75;
  let flat: number = 0;
  let arched: number = penalty;
  let crossed: number = 2 * penalty;
  for (let j: number = 1; j < n; j += 3) {
    const width: number = halves[2 * j + major]!;
    const depth: number = halves[2 * j + 1 - major]!;
    // One chord over 48 mm of a head cuts almost 3 mm into it.
    if (width > 0.024 && !curled && AutoMovieGeometryMath.hypot(
      middle[3 * j]! - centre[0], middle[3 * j + 1]! - centre[1], middle[3 * j + 2]! - centre[2],
    ) < 0.125) return [{ deep, columns: 3 }];
    for (const [aside, ahead] of SIDES) {
      const dx: number = width * aside;
      const dy: number = depth * ahead;
      let low: number = Infinity;
      let high: number = -Infinity;
      for (let m: number = 0; m < members.length; ++m) {
        const at: number = 3 * (n * m + j);
        const place: number = paths[at +
          major]! * dx +
          paths[at + 1 -
          major]! * dy;
        low = Math.min(low, place);
        high = Math.max(high, place);
      }
      const x: number = Math.abs(dx);
      const y: number = Math.abs(dy);
      const wanted: number = 0.5 * AutoMovieGeometryMath.hypot(x, y) +
        0.25 * (high -
        low);
      const plane: number = wanted - x;
      const arch: number = wanted - Math.max(x, (x + 1.18 * y) / 2);
      const cross: number = wanted - Math.max(x, y);
      flat += plane * plane / 8;
      arched += arch * arch / 8;
      crossed += cross * cross / 8;
    }
  }
  if (allowance >= 26 && crossed < Math.min(flat, arched))
    return [{ deep, columns: 2 }, { deep: !deep, columns: 2 }];
  return [{ deep, columns: arched < flat ? 3 : 2 }];
}

/** Fit one strip to a lock. */
function lay(
  { group, middle, frame: axes, mid, halves, stretch, along, paths, length }: ILock,
  centre: AutoMovieVector3Tuple,
  deep: boolean,
  columns: number,
  crossed: boolean,
): IDraft {
  const n: number = along.length;
  const last: number = n - 1;
  const { members }: IHumanHairGroup = group;
  const axis: number = deep ? 1 : 0;
  const rails: Float64Array = new Float64Array(3 * n * columns);
  // The crown of the arch looks away from the head all along the strip.
  const up: Float64Array = deep ? axes.across : axes.out;
  const third: number = 3 * Math.min(3, last);
  const sign: number = [0, 1, 2].reduce((sum: number, k: number): number =>
    sum + (middle[third + k]! - centre[k]!) * up[third + k]!, 0) < 0 ? -1 : 1;
  for (let j: number = 0; j < n; ++j) {
    const slope: { readonly tilt: number; readonly bias: number } | null = members.length >= 4
      ? section(j)
      : null;
    for (let column: number = 0; column < columns; ++column) {
      const across: number = (2 * column / (columns - 1) - 1) * NARROW;
      const arch: number = columns === 3
        ? sign * (column === 1 ? 0.73 : -0.45)
        : 0;
      const depth: number = slope === null
        ? arch
        : clamp(0.84 * arch + slope.bias + across * slope.tilt, 0.9);
      const x: number = mid[2 * j]! + (deep ? depth : across) * halves[2 * j]!;
      const y: number = mid[2 * j +
        1]! +
        (deep ? across : depth) * halves[2 * j +
        1]!;
      for (let k: number = 0; k < 3; ++k) {
        const at: number = 3 * j + k;
        rails[3 * (columns * j + column) + k] =
          middle[at]! + x * axes.across[at]! + y * axes.out[at]! + stretch[j]! * axes.down[at]!;
      }
    }
  }
  fair();
  lift();
  return {
    group,
    deep,
    crossed,
    columns,
    rails,
    along,
    rows: [0, last],
    paths,
    halves,
    length,
  };

  /** The line through the hairs of one station, for a wave slopes across its strip. */
  function section(
    j: number,
  ): { readonly tilt: number; readonly bias: number } {
    let sx: number = 0;
    let sy: number = 0;
    let xx: number = 0;
    let xy: number = 0;
    for (let m: number = 0; m < members.length; ++m) {
      const at: number = 3 * (n * m + j);
      const x: number = clamp(paths[at + axis]!, 1);
      const y: number = clamp(paths[at + 1 - axis]!, 1);
      sx += x;
      sy += y;
      xx += x * x;
      xy += x * y;
    }
    const count: number = members.length;
    // Two strips that cross keep their axes and meet inside the lock.
    const tilt: number = crossed
      ? 0
      : clamp(
          (xy - sx * sy / count) / (xx - sx * sx / count + 0.12 * count),
          0.55,
        );
    return { tilt, bias: clamp(0.72 * (sy - tilt * sx) / count, 0.42) };
  }

  /** Smooth each rail's distance from the middle, which a stray would pull. */
  function fair(): void {
    const before: Float64Array = rails.slice();
    const size: number = 3 * columns;
    for (let j: number = 1; j < last; ++j) {
      const t: number = (along[j]! -
        along[j -
        1]!) /
        (along[j +
        1]! - along[j -
        1]! ||
        1);
      for (let i: number = 0; i < size; ++i) {
        const at: number = 3 * j + i % 3;
        const low: number = before[(j - 1) * size + i]! - middle[at - 3]!;
        const high: number = before[(j + 1) * size + i]! - middle[at + 3]!;
        rails[j * size +
          i]! +=
          0.34 * (low + (high -
          low) * t - before[j * size +
          i]! +
          middle[at]!);
      }
    }
  }

  /** Raise the rails over the skull by the sag of the chord between them. */
  function lift(): void {
    for (let j: number = 1; j < last; ++j) {
      const x: number = middle[3 * j]! - centre[0];
      const y: number = middle[3 * j + 1]! - centre[1];
      const z: number = middle[3 * j + 2]! - centre[2];
      const r: number = AutoMovieGeometryMath.hypot(x, y, z);
      if (r >= 0.125 || r < 0.07) continue;
      const chord: number = 2 * halves[2 * j + axis]! * NARROW / (columns - 1);
      const rise: number = Math.min(0.0025, chord * chord / (8 * r)) * Math.min(1, (0.125 - r) / 0.015, j / 2) /
        r;
      for (let column: number = 0; column < columns; ++column) {
        const at: number = 3 * (columns * j + column);
        rails[at]! += rise * x;
        rails[at + 1]! += rise * y;
        rails[at + 2]! += rise * z;
      }
    }
  }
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
    const step = (from: number, to: number): AutoMovieVector3Tuple | null => from < 0 || to >= size
      ? null
      : unit(
          middle[to]! - middle[from]!,
          middle[to + 1]! - middle[from + 1]!,
          middle[to + 2]! - middle[from + 2]!,
        );
    const a: AutoMovieVector3Tuple | null = step(at - 3, at);
    const b: AutoMovieVector3Tuple | null = step(at, at + 3);
    const tangent: AutoMovieVector3Tuple = unit(
      (a?.[0] ?? 0) + (b?.[0] ?? 0), (a?.[1] ?? 0) + (b?.[1] ?? 0), (a?.[2] ?? 0) + (b?.[2] ?? 0),
    ) ?? b ?? before ?? [0, -1, 0];
    const [tx, ty, tz]: AutoMovieVector3Tuple = tangent;
    if (before === null) {
      const [x, y, z]: AutoMovieVector3Tuple = outward(middle, at, centre);
      width = [y * tz - z * ty, z * tx - x * tz, x * ty - y * tx];
      if (AutoMovieGeometryMath.hypot(width[0], width[1], width[2]) < 1e-6)
        width = Math.abs(tz) < 0.9 ? [-ty, tx, 0] : [tz, 0, -tx];
    } else {
      const d: number = 1 + before[0] * tx + before[1] * ty + before[2] * tz;
      if (d > 1e-6) {
        const turned: number = -(width[0] * tx +
          width[1] * ty +
          width[2] * tz) /
          d;
        width = [
          width[0] + turned * (before[0] + tx), width[1] + turned * (before[1] + ty), width[2] + turned * (before[2] + tz),
        ];
      }
    }
    const lean: number = width[0] * tx + width[1] * ty + width[2] * tz;
    width =
      unit(width[0] - lean * tx, width[1] - lean * ty, width[2] - lean * tz) ?? width;
    across.set(width, at);
    down.set([tx, ty, tz], at);
    out.set(
      [
        ty * width[2] - tz * width[1],
        tz * width[0] - tx * width[2],
        tx * width[1] - ty * width[0],
      ],
      at,
    );
    before = [tx, ty, tz];
  }
  return { across, out, down };
}

/** Direction out of the head, which goes on below the eyes as a cylinder. */
function outward(
  points: Float64Array,
  at: number,
  centre: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return unit(points[at]! - centre[0], Math.max(0, points[at + 1]! - centre[1]), points[at + 2]! - centre[2]) ??
    [0, 1, 0];
}

function unit(x: number, y: number, z: number): AutoMovieVector3Tuple | null {
  const norm: number = Math.sqrt(x * x + y * y + z * z);
  return norm < 1e-9 ? null : [x / norm, y / norm, z / norm];
}

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/** Four sides from which the outline of a lock is seen, 45 degrees apart: cosine and sine of each. */
const SIDES: readonly (readonly [number, number])[] = [
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
];

/** Fewest rows of a strip, so that it bends over the skull. */
const ROWS: number = 11;

/** Breadth of a strip over that of its lock. */
const NARROW: number = 0.94;
