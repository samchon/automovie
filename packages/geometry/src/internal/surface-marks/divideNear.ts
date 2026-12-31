import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSpatialQueryEntry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import { collectSpatialQueryCandidates } from "../mesh-query-hierarchy/collectSpatialQueryCandidates";
import { weldPoints } from "../mesh-topology/weldPoints";
import type { ISizedSpan } from "./ISizedSpan";
import type { IThinWidth } from "./IThinWidth";
import { missesThin } from "./missesThin";

/**
 * Divide the triangles of a surface that meet some places until their edges are short enough.
 *
 * In each round the longest edge of every triangle that is too long is halved, for all triangles at that
 * edge. So the surface never opens, also where two corners share one place at a seam.
 */
export function divideNear(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  places: readonly ISizedSpan[],
): IDivided {
  const at: number[] = Array.from(positions);
  const middles: number[] = [];
  /** The number of the place of each corner. Corners at a seam share it. */
  const spot: number[] = Array.from(weldPoints(positions, 0));
  let count: number = spot.length;
  /** The middle of two corners, and the place in the middle of two places. */
  const added: Map<number, number> = new Map();
  const halves: Map<number, number> = new Map();

  const search: IAutoMovieMeshQueryHierarchy<IPlace> = buildMeshQueryHierarchy(
    places.map(({ least, most, size, thin }, ordinal): IPlace => ({
      ordinal,
      low: [...least],
      high: [...most],
      // A place without an end is halved within the finite numbers.
      centre: least.map((value, axis) =>
        Math.max(-Number.MAX_VALUE, value) / 2 + Math.min(Number.MAX_VALUE, most[axis]!) / 2),
      size,
      thin,
    })),
  );
  let open: ITriangle[] = [];
  const done: number[] = [];
  for (let first: number = 0; first < indices.length; first += 3) {
    const corners: readonly number[] = [
      indices[first]!,
      indices[first + 1]!,
      indices[first + 2]!,
    ];
    open.push(triangleOf(
      corners,
      collectSpatialQueryCandidates(search, boxOf(corners), undefined, "overlap"),
    ));
  }
  let whole: boolean = true;
  for (;;) {
    const marks: Set<number> = new Set();
    for (const { long } of open) if (long !== null) marks.add(long);
    if (marks.size === 0) break;
    if (open.length > MOST) {
      whole = false;
      break;
    }
    const next: typeof open = [];
    for (let t: number = 0; t < open.length; ++t) {
      const triangle: ITriangle = open[t]!;
      const { corners, near }: ITriangle = triangle;
      const c0: number = corners[0]!;
      const c1: number = corners[1]!;
      const c2: number = corners[2]!;
      const s0: number = spot[c0]!;
      const s1: number = spot[c1]!;
      const s2: number = spot[c2]!;
      const cut01: boolean = marks.has(pair(s0, s1));
      const cut12: boolean = marks.has(pair(s1, s2));
      const cut20: boolean = marks.has(pair(s2, s0));
      if (!cut01 && !cut12 && !cut20) {
        next.push(triangle);
        continue;
      }
      const parts: readonly (readonly number[])[] = split(corners, [
        cut01 ? middle(c0, c1) : null,
        cut12 ? middle(c1, c2) : null,
        cut20 ? middle(c2, c0) : null,
      ]);
      for (let p: number = 0; p < parts.length; ++p) {
        const part: readonly number[] = parts[p]!;
        next.push(triangleOf(part, meeting(part, near)));
      }
    }
    open = next;
  }
  for (const { corners } of open) done.push(...corners);
  return {
    positions: Float64Array.from(at),
    middles: Uint32Array.from(middles),
    indices: Uint32Array.from(done),
    whole,
  };

  /** A triangle with the edge that one of its places wants halved. Both stay until it is divided. */
  function triangleOf(corners: readonly number[], near: readonly IPlace[]): ITriangle {
    let long: number | null = null;
    if (near.length > 0) {
      const [side, length]: readonly [number, number] = longest(corners);
      const [a, b, c]: readonly IAutoMovieVector3[] = near.some(({ thin }) => thin.length > 0)
        ? corners.map((corner) => ({ x: at[3 * corner]!, y: at[3 * corner + 1]!, z: at[3 * corner + 2]! }))
        : [];
      if (near.some(({ size, thin }) => length > size ||
        thin.some((one) => missesThin(a!, b!, c!, length, one))))
        long = pair(spot[corners[side]!]!, spot[corners[(side + 1) % 3]!]!);
    }
    return { corners, near, long };
  }

  function boxOf([a, b, c]: readonly number[]): IAutoMovieSpatialQueryEntry {
    const low: number[] = [];
    const high: number[] = [];
    for (let axis: number = 0; axis < 3; ++axis) {
      const p: number = at[3 * a! + axis]!;
      const q: number = at[3 * b! + axis]!;
      const r: number = at[3 * c! + axis]!;
      low.push(Math.min(p, q, r));
      high.push(Math.max(p, q, r));
    }
    return { ordinal: 0, low, high, centre: low };
  }

  function meeting(corners: readonly number[], those: readonly IPlace[]): readonly IPlace[] {
    if (those.length === 0) return those;
    const own: IAutoMovieSpatialQueryEntry = boxOf(corners);
    return those.filter(({ low, high }) =>
      own.high[0]! >= low[0]! && own.low[0]! <= high[0]! &&
      own.high[1]! >= low[1]! && own.low[1]! <= high[1]! &&
      own.high[2]! >= low[2]! && own.low[2]! <= high[2]!);
  }

  function longest(corners: readonly number[]): readonly [number, number] {
    let [found, most]: [number, number] = [0, -1];
    for (let side: number = 0; side < 3; ++side) {
      const [a, b]: readonly [number, number] = [
        3 * corners[side]!,
        3 * corners[(side + 1) % 3]!,
      ];
      const x: number = at[a]! - at[b]!;
      const y: number = at[a + 1]! - at[b + 1]!;
      const z: number = at[a + 2]! - at[b + 2]!;
      const square: number = x * x + y * y + z * z;
      if (square > most) [found, most] = [side, square];
    }
    return [found, Math.sqrt(most)];
  }

  function middle(a: number, b: number): number {
    const key: number = pair(a, b);
    const known: number | undefined = added.get(key);
    if (known !== undefined) return known;
    const corner: number = spot.length;
    added.set(key, corner);
    middles.push(a, b);
    for (const axis of [0, 1, 2])
      at.push((at[3 * a + axis]! + at[3 * b + axis]!) / 2);
    const between: number = pair(spot[a]!, spot[b]!);
    if (!halves.has(between)) halves.set(between, count++);
    spot.push(halves.get(between)!);
    return corner;
  }
}

/**
 * Triangles beyond which a surface is divided no further.
 *
 * A picture of 1920 by 1080 has two million places, so a surface that fills it shows ten of them for each
 * triangle.
 */
const MOST: number = 200_000;

/** A place in the search tree over all of them. */
interface IPlace extends IAutoMovieSpatialQueryEntry {
  /** Greatest edge in it, metres. */
  readonly size: number;

  /** Thin widths in it that need finer edges where they meet the surface. */
  readonly thin: readonly IThinWidth[];
}

/** A triangle that is not divided yet. */
interface ITriangle {
  readonly corners: readonly number[];

  /** The places that its box meets. */
  readonly near: readonly IPlace[];

  /** The number of its longest edge where that is too long, or `null`. */
  readonly long: number | null;
}

/** A surface that was divided. */
interface IDivided {
  /** Corners with those that were added, three numbers each. */
  readonly positions: Float64Array;

  /** Two earlier corners for each one that was added. */
  readonly middles: Uint32Array;

  /** Three corners for each triangle. */
  readonly indices: Uint32Array;

  /** Whether every triangle in a place has its size. */
  readonly whole: boolean;
}

/** One number for two, which are far below the 26 bits that each has here. */
function pair(a: number, b: number): number {
  return a < b ? a * 0x4000000 + b : b * 0x4000000 + a;
}

/** The parts of a triangle some of whose sides are cut in the middle, turned the same way. */
function split(
  [a, b, c]: readonly number[],
  [ab, bc, ca]: readonly (number | null)[],
): readonly (readonly number[])[] {
  // The side that is cut comes first, and then the one behind it.
  if (ab === null && bc === null && ca === null) return [[a!, b!, c!]];
  if (ab === null) return split([b!, c!, a!], [bc!, ca!, ab]);
  if (bc === null && ca !== null) return split([c!, a!, b!], [ca!, ab!, bc]);
  if (bc === null) return [[a!, ab!, c!], [ab!, b!, c!]];
  if (ca === null) return [[ab!, b!, bc!], [a!, ab!, c!], [ab!, bc!, c!]];
  return [
    [a!, ab!, ca!],
    [ab!, b!, bc!],
    [ca!, bc!, c!],
    [ab!, bc!, ca!],
  ];
}
