import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBed } from "./IHumanHairBed";
import type { IHumanHairLocks } from "./IHumanHairLocks";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { meetHumanHairSides } from "./meetHumanHairSides";

/**
 * Prepare the distances from a card to the locks beside it.
 *
 * Every lock is stood for by the hair nearest to its mean.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0), `index_locks`
 *   and `shingle_width`: a lock counts as a neighbour within 7 mm along, 6 mm out and
 *   beyond 3 mm across, and without one its distance is 19 mm.
 *
 * @param strands Hair of the cut.
 * @param locks Locks it was hung in.
 * @param hairs Hairs that cards may cover.
 */
export function spaceHumanHairCards(
  { points, positions }: Pick<IHumanHairStrands, "points" | "positions">,
  locks: Pick<IHumanHairLocks, "of" | "sides">,
  hairs: readonly number[],
): IHumanHairBed["pitch"] {
  const members: Map<number, number[]> = new Map();
  for (const hair of hairs) {
    const own: number[] | undefined = members.get(locks.of[hair]!);
    if (own === undefined) members.set(locks.of[hair]!, [hair]);
    else own.push(hair);
  }
  const cells: Map<string, IStation[]> = new Map();
  for (const [lock, own] of members) {
    const hair: number = lead(own);
    for (let k: number = 1; k < points; ++k) {
      const a: number = 3 * (points * hair + k - 1);
      const step: AutoMovieVector3Tuple = [
        positions[a + 3]! - positions[a]!,
        positions[a + 4]! - positions[a + 1]!,
        positions[a + 5]! - positions[a + 2]!,
      ];
      const length: number = Math.hypot(...step);
      if (length === 0) continue;
      const parts: number = Math.ceil(length / STEP);
      for (let part: number = 0; part < parts; ++part) {
        const t: number = (part + 0.5) / parts;
        const position: AutoMovieVector3Tuple = [
          positions[a]! + t * step[0],
          positions[a + 1]! + t * step[1],
          positions[a + 2]! + t * step[2],
        ];
        const key: string = position.map(bin).join();
        const station: IStation = {
          position,
          lock,
          side: locks.sides[hair]!,
          along: [step[0] / length, step[1] / length, step[2] / length],
        };
        const cell: IStation[] | undefined = cells.get(key);
        if (cell === undefined) cells.set(key, [station]);
        else cell.push(station);
      }
    }
  }
  return (
    lock,
    side,
    point,
    [across, along, out],
  ): readonly [number, number] => {
    let left: number = ALONE;
    let right: number = ALONE;
    const [i, j, k]: number[] = point.map(bin);
    for (let near: number = 0; near < 27; ++near)
      for (const other of cells.get(
        `${i! + near % 3 - 1},${j! + Math.floor(near / 3) % 3 - 1},${k! + Math.floor(near / 9) - 1}`,
      ) ?? []) {
        if (
          other.lock === lock ||
          !meetHumanHairSides(side, other.side) ||
          Math.abs(dot(other.along, along)) < 0.65
        )
          continue;
        const gap: AutoMovieVector3Tuple = [
          other.position[0] - point[0],
          other.position[1] - point[1],
          other.position[2] - point[2],
        ];
        const aside: number = dot(gap, across);
        if (
          Math.abs(aside) <= 0.003 ||
          Math.abs(dot(gap, along)) >= 0.007 ||
          Math.abs(dot(gap, out)) >= 0.006
        )
          continue;
        if (aside < 0) left = Math.min(left, -aside);
        else right = Math.min(right, aside);
      }
    return [left, right];
  };

  /** The hair nearest to the mean of its lock at the root, the middle and the tip. */
  function lead(own: readonly number[]): number {
    const at: readonly number[] = [0, Math.floor((points - 1) / 2), points - 1];
    const mean: Float64Array = new Float64Array(9);
    const read = (hair: number, i: number): number => positions[3 * (points * hair +
      at[Math.floor(i / 3)]!) +
      i % 3]!;
    for (const hair of own)
      for (let i: number = 0; i < 9; ++i)
      mean[i]! += read(hair, i) / own.length;
    let best: number = own[0]!;
    let least: number = Infinity;
    for (const hair of own) {
      const error: number = mean.reduce(
        (sum: number, value: number, i: number): number => sum + (read(hair, i) - value) ** 2,
        0,
      );
      if (error < least) {
        least = error;
        best = hair;
      }
    }
    return best;
  }
}

/** A place on the hair that leads a lock. */
interface IStation {
  readonly position: AutoMovieVector3Tuple;
  readonly along: AutoMovieVector3Tuple;
  readonly lock: number;
  readonly side: number;
}

function bin(value: number): number {
  return Math.floor(value / CELL);
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Edge of a cell, the source's, metres. */
const CELL: number = 0.018;

/** Step between two stations, about a third of a cell as in the source, metres. */
const STEP: number = 0.006;

/** Distance to the next lock where there is none, metres. */
const ALONE: number = 0.019;
