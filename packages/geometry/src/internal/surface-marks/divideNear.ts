import { weldPoints } from "../mesh-topology/weldPoints";
import type { ISizedSpan } from "./ISizedSpan";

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

  let open: { readonly corners: readonly number[]; readonly near: readonly ISizedSpan[] }[] = [];
  const done: number[] = [];
  for (let first: number = 0; first < indices.length; first += 3) {
    const corners: readonly number[] = [
      indices[first]!,
      indices[first + 1]!,
      indices[first + 2]!,
    ];
    open.push({ corners, near: meeting(corners, places) });
  }
  let whole: boolean = true;
  for (;;) {
    const marks: Set<number> = new Set();
    for (const { corners, near } of open) {
      if (near.length === 0) continue;
      const [side, length]: readonly [number, number] = longest(corners);
      if (near.some(({ size }) => length > size))
        marks.add(pair(spot[corners[side]!]!, spot[corners[(side + 1) % 3]!]!));
    }
    if (marks.size === 0) break;
    if (open.length > MOST) {
      whole = false;
      break;
    }
    const next: typeof open = [];
    for (const { corners, near } of open) {
      const cut: readonly (number | null)[] = corners.map((corner, side) => {
        const other: number = corners[(side + 1) % 3]!;
        return marks.has(pair(spot[corner]!, spot[other]!))
          ? middle(corner, other)
          : null;
      });
      const parts: readonly (readonly number[])[] = split(corners, cut);
      for (const part of parts)
        next.push({ corners: part, near: parts.length === 1 ? near : meeting(part, near) });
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

  function meeting(
    [a, b, c]: readonly number[],
    those: readonly ISizedSpan[],
  ): readonly ISizedSpan[] {
    return those.filter(({ least, most }) => {
      for (let axis: number = 0; axis < 3; ++axis) {
        const [p, q, r]: readonly [number, number, number] = [
          at[3 * a! + axis]!,
          at[3 * b! + axis]!,
          at[3 * c! + axis]!,
        ];
        if (Math.max(p, q, r) < least[axis]! || Math.min(p, q, r) > most[axis]!)
          return false;
      }
      return true;
    });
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
