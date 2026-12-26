import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  IAutoMovieQuadraticRow,
  IAutoMovieResolvedContact,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ILevelPoint } from "./ILevelPoint";
import { leastUnderRows } from "./leastUnderRows";
import { readContactShare } from "./readContactShare";

/**
 * Share one force among the corners of contacts by parallel forces.
 *
 * Of all parts `b >= 0` of the force that sum to 1, meet its line and keep every stated
 * share, force and limit, those with the least sum over the contacts of `n sum(b^2)` are
 * taken, `n` the number of corners. That factor makes the answer independent of how
 * finely a site is outlined. The goal is strictly convex, so the answer is single.
 *
 * @param force The whole force, with a part along y above 0.
 * @param line A point on its line.
 * @param scale A length that measures the contacts, metres.
 * @returns The part of each corner, contact by contact, or nothing where parallel
 *   forces cannot do it.
 */
export function shareMassLoad(
  contacts: readonly IAutoMovieResolvedContact[],
  force: Vector,
  line: Vector,
  scale: number,
): readonly number[][] | undefined {
  const parts: { readonly first: number; readonly count: number }[] = [];
  const diagonal: number[] = [];
  const places: ILevelPoint[] = [];
  for (const { corners } of contacts) {
    parts.push({ first: places.length, count: corners.length });
    for (const corner of corners) {
      const rise: number = (line.y - corner.y) / force.y;
      places.push({
        x: (corner.x + rise * force.x - line.x) / scale,
        z: (corner.z + rise * force.z - line.z) / scale,
      });
      diagonal.push(2 * corners.length);
    }
  }
  const all: readonly number[] = places.map((_, index) => index);
  const rows: IAutoMovieQuadraticRow[] = [
    { indices: all, weights: places.map(() => 1), lower: 1, upper: 1 },
    { indices: all, weights: places.map(({ x }) => x), lower: 0, upper: 0 },
    { indices: all, weights: places.map(({ z }) => z), lower: 0, upper: 0 },
    ...all.map((index): IAutoMovieQuadraticRow => ({ indices: [index], weights: [1], lower: 0, upper: null })),
  ];
  for (const [index, contact] of contacts.entries()) {
    const bounds = readContactShare(contact, force);
    if (bounds === null) return undefined;
    const { least, most } = bounds;
    if (least > most + 64 * Number.EPSILON) return undefined;
    const { first, count } = parts[index]!;
    if (least > 0 || most < 1)
      rows.push({
        indices: Array.from({ length: count }, (_, corner) => first + corner),
        weights: new Array<number>(count).fill(1), lower: least, upper: most,
      });
  }
  let found: readonly number[] | undefined = leastUnderRows(diagonal, rows);
  if (!found) {
    const { status, primal } = Math3.solveQuadraticProgram({
      diagonal,
      linear: diagonal.map(() => 0),
      rows,
    });
    if (status !== 1) return undefined;
    found = primal;
  }
  const kept: readonly number[] = found.map((part) => Math.max(0, part));
  // The parts sum to 1 but for the rounding of the program, which must not change the weight.
  const sum: number = kept.reduce((total, part) => total + part, 0);
  return parts.map(({ first, count }) =>
    kept.slice(first, first + count).map((part) => part / sum),
  );
}
