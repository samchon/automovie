import { AutoMovieGeometryShortestPathOperations } from "@automovie/geometry";

import { HUMAN_LIP_CLOSURE } from "./HUMAN_LIP_CLOSURE";
import type { IHumanLipSeal } from "./IHumanLipSeal";

/**
 * Prepare the closure of the lips in any pose.
 *
 * Expressions are stored one by one and add up, so two that each close the
 * mouth push the lips through each other. Read the free edges where the pose
 * puts them. At each lateral position the lips then share the way to contact
 * (`HUMAN_LIP_CLOSURE`).
 *
 * The red of a lip moves whole. From its border the motion fades along the skin
 * with the smoothstep `3 t^2 - 2 t^3` and ends at the lip's `reach`, so the skin of
 * the chin gives the way, as over a real jaw. Inside the mouth it fades from the
 * edge to the lining bound to the bone. A place as far from one edge as from the
 * other takes half of each lip's motion, and one twice as far from the other takes
 * its own lip's alone.
 * A place at some distance from its lip's edge follows the mean way of the part
 * of the edge within that distance to either side, so the edge's own small waves
 * do not run down the chin. The lips join at the corners, where the edges fold
 * back on themselves and one lateral position has two places. The way forward is
 * therefore the mean over at least `FOLD` to either side, with none in the corners
 * and beyond them.
 *
 * @param input The skin at rest in metres, its triangles, each vertex's first
 *   coincident copy, the lips' edges (`readHumanMouthRimSides`), the lining by
 *   vertex, and the height of each lip's red and its reach on the skin in metres.
 * @returns The closure, or null for a skin without two edges.
 */
export function prepareHumanLipSeal(input: {
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  coincident: Int32Array;
  rimSides: Int8Array;
  /** 0 for skin, 1 for lining that is free and 2 for lining bound to the bone. */
  lining: Uint8Array;
  upper: IHumanLipReach;
  lower: IHumanLipReach;
}): IHumanLipSeal | null {
  const { positions, indices, coincident, rimSides, lining }: typeof input = input;
  const upper: number[] = across(1);
  const lower: number[] = across(-1);
  if (upper.length < 2 || lower.length < 2) return null;

  // Distances run over welded edges near the mouth.
  const farthest: number = Math.max(input.upper.reach, input.lower.reach);
  const links: Map<number, number[]> = new Map();
  const [low, high]: [number[], number[]] = [[0, 1, 2], [0, 1, 2]].map(
    (axes: number[], end: number): number[] =>
      axes.map((axis: number): number => {
        const row: number[] = [...upper, ...lower].map(
          (v: number): number => positions[3 * v + axis]!,
        );
        return end === 0
          ? Math.min(...row) - 2 * farthest
          : Math.max(...row) + 2 * farthest;
      }),
  ) as [number[], number[]];
  function near(v: number): boolean {
    return low.every((value: number, axis: number): boolean =>
      positions[3 * v + axis]! >= value && positions[3 * v + axis]! <= high[axis]!);
  }
  const copies: Map<number, number[]> = new Map();
  for (let t: number = 0; t < indices.length; t += 3) {
    if (!near(indices[t]!) && !near(indices[t + 1]!) && !near(indices[t + 2]!))
      continue;
    for (let k: number = 0; k < 3; ++k) {
      const a: number = coincident[indices[t + k]!]!;
      const b: number = coincident[indices[t + (k + 1) % 3]!]!;
      if (a === b) continue;
      push(links, a, b);
      push(links, b, a);
      push(copies, a, indices[t + k]!);
    }
  }
  function measure(sources: Iterable<number>, limit: number): Float64Array {
    return AutoMovieGeometryShortestPathOperations.searchShortestPaths({
      count: positions.length / 3,
      limit,
      sources: Array.from(sources, (
        v: number,
      ): { node: number; distance: number } => ({
        node: coincident[v]!, distance: 0,
      })),
      edges: (
        from: number,
        offer: (other: number, length: number) => void,
      ): void => {
        for (const other of links.get(from) ?? [])
          offer(other, Math.hypot(
            positions[3 * other]! - positions[3 * from]!,
            positions[3 * other + 1]! - positions[3 * from + 1]!,
            positions[3 * other + 2]! - positions[3 * from + 2]!,
          ));
      },
    });
  }
  // A share reads the other edge up to twice the way to its own.
  const above: Float64Array = measure(upper, 2 * farthest);
  const below: Float64Array = measure(lower, 2 * farthest);
  const wall: Float64Array = measure(
    [...links.keys()].filter((v: number): boolean => lining[v] === 2),
    farthest,
  );

  /** Share of a lip's motion at a distance from its edge. */
  function fade(
    own: number,
    other: number,
    fixed: number | undefined,
    { red, reach }: IHumanLipReach,
  ): number {
    if (!(own < reach)) return 0;
    const t: number = fixed === undefined
      ? Math.min(1, (reach - own) / (reach - red))
      : Math.min(
          1 - own / reach,
          fixed === Infinity ? 1 : fixed / (own + fixed),
        );
    const lip: number = own === 0
      ? other === 0
        ? 0.5
        : 1
      : Math.min(1, other / (2 * own));
    return t * t * (3 - 2 * t) * lip;
  }
  const shares: [vertex: number, share: number, away: number][] = [];
  for (const [v, list] of copies) {
    const fixed: number | undefined = lining[v] === 0 ? undefined : wall[v]!;
    const share: number =
      HUMAN_LIP_CLOSURE.upper * fade(above[v]!, below[v]!, fixed, input.upper) -
      (1 -
        HUMAN_LIP_CLOSURE.upper) * fade(below[v]!, above[v]!, fixed, input.lower);
    if (share !== 0)
      for (const copy of new Set(list))
      shares.push([copy, share, Math.min(above[v]!, below[v]!)]);
  }
  shares.sort(([a], [b]): number => a - b);
  const vertices: number[] = shares.map(([v]): number => v);

  // The lower lip stands some way behind or before the upper one at rest, and keeps it.
  const rest: number[] = [0, 0];
  const at: number[] = [0, 0];
  function write(
    posed: ArrayLike<number>,
    out: Float64Array,
    whole: boolean,
  ): void {
    const [from, to]: [number, number] = range(posed);
    const [start, end]: [number, number] = range(positions);
    /** The way to contact at a lateral position, forward and up. */
    function way(z: number, axis: 0 | 1): number {
      if (!read(posed, z, at) || !(whole || at[1]! < 0)) return 0;
      if (axis === 1) return -at[1]!;
      return whole && read(positions, start + (z - from) * (end - start) / (to - from), rest)
        ? rest[0]! - at[0]!
        : 0;
    }
    // Between two vertices of the edges the way runs straight.
    const stations: number[] = [from, ...[...upper, ...lower]
      .map((v: number): number => posed[3 * v + 2]!)
      .filter((z: number): boolean => z > from && z < to)
      .sort((a: number, b: number): number => a - b), to];
    const ways: [number[], number[]] = [
      stations.map((z: number, k: number): number =>
        k === 0 || k === stations.length - 1 ? 0 : way(z, 0),
      ),
      stations.map((z: number): number => way(z, 1)),
    ];
    const sums: [number[], number[]] = [
      accumulate(stations, ways[0]),
      accumulate(stations, ways[1]),
    ];
    shares.forEach((
      [v, share, away]: [number, number, number],
      i: number,
    ): void => {
      const z: number = Math.max(from, Math.min(to, posed[3 * v + 2]!));
      for (const axis of [0, 1] as const) {
        const reach: number = axis === 0 ? Math.max(FOLD, away) : away;
        out[3 * i + axis] = share * (reach === 0
          ? way(z, axis)
          : (integrate(stations, ways[axis], sums[axis], z + reach) -
              integrate(stations, ways[axis], sums[axis], z - reach)) / (2 * reach));
      }
      out[3 * i + 2] = 0;
    });
  }

  /** The lateral range that both edges span in a pose. */
  function range(posed: ArrayLike<number>): [number, number] {
    const ends = (list: readonly number[]): [number, number] => {
      let min: number = Infinity;
      let max: number = -Infinity;
      for (const v of list) {
        min = Math.min(min, posed[3 * v + 2]!);
        max = Math.max(max, posed[3 * v + 2]!);
      }
      return [min, max];
    };
    const [a, b]: [number, number] = ends(upper);
    const [c, d]: [number, number] = ends(lower);
    return [Math.max(a, c), Math.min(b, d)];
  }

  /**
   * The upper edge's place over the lower one's at a lateral position, forward
   * and up. An edge that folds back passes a position more than once, and its
   * nearest parts count.
   */
  function read(posed: ArrayLike<number>, z: number, out: number[]): boolean {
    let best: number = Infinity;
    pass(posed, upper, z, (x: number, y: number): void => {
      pass(posed, lower, z, (otherX: number, otherY: number): void => {
        if (Math.abs(y - otherY) >= best) return;
        best = Math.abs(y - otherY);
        out[0] = x - otherX;
        out[1] = y - otherY;
      });
    });
    return best < Infinity;
  }

  /** The two free edges from the person's left to their right. */
  function across(side: number): number[] {
    const list: number[] = [];
    for (let v: number = 0; v < rimSides.length; ++v)
      if (rimSides[v] === side) list.push(v);
    return list.sort(
      (a: number, b: number): number => positions[3 * a + 2]! - positions[3 * b + 2]!,
    );
  }
  return {
    vertices,
    edges: [...upper, ...lower],
    crossing: (posed: ArrayLike<number>): number => {
      const [from, to]: [number, number] = range(posed);
      let worst: number = 0;
      for (const v of upper) {
        const z: number = posed[3 * v + 2]!;
        if (z >= from && z <= to && read(posed, z, at))
          worst = Math.max(worst, -at[1]!);
      }
      return worst;
    },
    part: (posed: ArrayLike<number>, out: Float64Array): void =>
      write(posed, out, false),
    close: (posed: ArrayLike<number>, out: Float64Array): void =>
      write(posed, out, true),
  };
}

/** Length over which the edges fold at a corner of the mouth, metres. ESTIMATE. */
const FOLD: number = 0.002;

/** How far a lip's motion runs on the skin, metres from its edge. */
interface IHumanLipReach {
  /** Height of the red, which moves whole. */
  red: number;

  /** Where the motion ends. */
  reach: number;
}

function push(map: Map<number, number[]>, key: number, value: number): void {
  const list: number[] | undefined = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

/** The integral of a broken line from its first station to each of them. */
function accumulate(
  stations: readonly number[],
  values: readonly number[],
): number[] {
  let sum: number = 0;
  return stations.map((z: number, k: number): number =>
    k === 0
      ? 0
      : (sum += (z - stations[k - 1]!) * (values[k]! + values[k - 1]!) / 2),
  );
}

/** That integral up to any place, the line's ends held beyond its stations. */
function integrate(
  stations: readonly number[],
  values: readonly number[],
  sums: readonly number[],
  z: number,
): number {
  const last: number = stations.length - 1;
  if (z <= stations[0]!) return (z - stations[0]!) * values[0]!;
  if (z >= stations[last]!)
    return sums[last]! +
    (z -
    stations[last]!) * values[last]!;
  let low: number = 0;
  let high: number = last;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (stations[middle]! <= z) low = middle;
    else high = middle;
  }
  const along: number = z - stations[low]!;
  const slope: number = (values[high]! -
    values[low]!) /
    (stations[high]! -
    stations[low]!);
  return sums[low]! + along * (values[low]! + slope * along / 2);
}

/** Visit each place where an edge passes a lateral position. */
function pass(
  posed: ArrayLike<number>,
  edge: readonly number[],
  z: number,
  visit: (x: number, y: number) => void,
): void {
  for (let k: number = 1; k < edge.length; ++k) {
    const a: number = 3 * edge[k - 1]!;
    const b: number = 3 * edge[k]!;
    const share: number = (z - posed[a + 2]!) / (posed[b + 2]! - posed[a + 2]!);
    if (!(share >= 0 && share <= 1)) continue;
    visit(
      posed[a]! + share * (posed[b]! - posed[a]!),
      posed[a + 1]! + share * (posed[b + 1]! - posed[a + 1]!),
    );
  }
}
