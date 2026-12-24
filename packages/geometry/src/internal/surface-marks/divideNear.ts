import type { ISpan } from "./ISpan";

/** Triangles beyond which a surface is divided no further. */
const MOST: number = 200_000;

/** A part of space in which a surface is divided to a size. */
interface IPlace extends ISpan {
  /** Longest edge that may stay there, metres. */
  readonly size: number;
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

/**
 * Divide the triangles of a surface that meet some places until their edges are short enough.
 *
 * In each round the longest edge of every triangle that is too long is halved, for all triangles at that
 * edge. So the surface never opens, also where two corners share one place at a seam.
 */
export function divideNear(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  places: readonly IPlace[],
): IDivided {
  const at: number[] = Array.from(positions);
  const middles: number[] = [];
  const spots: Map<string, number> = new Map();
  /** The number of the place of each corner. Corners at a seam share it. */
  const spot: number[] = [];
  for (let corner: number = 0; 3 * corner < at.length; ++corner) {
    const key: string = `${at[3 * corner]} ${at[3 * corner + 1]} ${at[3 * corner + 2]}`;
    if (!spots.has(key)) spots.set(key, spots.size);
    spot.push(spots.get(key)!);
  }
  let count: number = spots.size;
  /** The middle of two corners, and the place in the middle of two places. */
  const added: Map<string, number> = new Map();
  const halves: Map<string, number> = new Map();

  let open: { readonly corners: readonly number[]; readonly near: readonly IPlace[] }[] = [];
  const done: number[] = [];
  for (let first: number = 0; first < indices.length; first += 3) {
    const corners: readonly number[] = [indices[first]!, indices[first + 1]!, indices[first + 2]!];
    open.push({ corners, near: meeting(corners, places) });
  }
  let whole: boolean = true;
  for (;;) {
    const marks: Set<string> = new Set();
    for (const { corners, near } of open) {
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
        return marks.has(pair(spot[corner]!, spot[other]!)) ? middle(corner, other) : null;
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
    corners: readonly number[],
    those: readonly IPlace[],
  ): readonly IPlace[] {
    return those.filter(({ least, most }) =>
      [0, 1, 2].every((axis) => {
        const values: readonly number[] = corners.map((corner) => at[3 * corner + axis]!);
        return Math.max(...values) >= least[axis]! && Math.min(...values) <= most[axis]!;
      }));
  }

  function longest(corners: readonly number[]): readonly [number, number] {
    let found: readonly [number, number] = [0, -1];
    for (const side of [0, 1, 2]) {
      const [a, b]: readonly number[] = [corners[side]!, corners[(side + 1) % 3]!];
      const length: number = Math.sqrt([0, 1, 2].reduce(
        (sum, axis) => sum + (at[3 * a! + axis]! - at[3 * b! + axis]!) ** 2,
        0,
      ));
      if (length > found[1]) found = [side, length];
    }
    return found;
  }

  function middle(a: number, b: number): number {
    const key: string = pair(a, b);
    const known: number | undefined = added.get(key);
    if (known !== undefined) return known;
    const corner: number = spot.length;
    added.set(key, corner);
    middles.push(a, b);
    for (const axis of [0, 1, 2]) at.push((at[3 * a + axis]! + at[3 * b + axis]!) / 2);
    const between: string = pair(spot[a]!, spot[b]!);
    if (!halves.has(between)) halves.set(between, count++);
    spot.push(halves.get(between)!);
    return corner;
  }
}

function pair(a: number, b: number): string {
  return a < b ? `${a} ${b}` : `${b} ${a}`;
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
  return [[a!, ab!, ca!], [ab!, b!, bc!], [ca!, bc!, c!], [ab!, bc!, ca!]];
}
