import type { ICarried } from "./ICarried";
import type { ILooseBlock } from "./ILooseBlock";
import type { ILooseShape } from "./ILooseShape";
import { weighLooseCell } from "./weighLooseCell";

/**
 * Find the points that carry a site behind a change of the matter around it.
 *
 * A point goes on in the first new one that comes from it alone, and others are copies on
 * the other side of a cut. A site whose cell was cut or between whose points a cut runs would tie
 * both halves together. It is looked up by its place at rest instead: in the new cell
 * that came from one cell at the site alone and holds this place deepest. So it stays on one
 * half, and it does not jump where its points were corners of one cell, because a place in a
 * cell is linear in its corners.
 *
 * @returns `null` where nothing of the matter at the site is left.
 */
export function carryLooseSite(
  before: ILooseShape,
  after: ILooseShape,
  { points: count, from }: ILooseBlock,
  width: number,
  { points, weights }: ICarried,
): ICarried | null {
  /** The points of the block before of which a new point is made. */
  const origins: readonly (readonly number[])[] = Array.from(
    { length: count },
    (_: unknown, point: number): readonly number[] => {
      if (!from) return [point];
      const first: number = width * point;
      const sources: number[] = [];
      for (let at: number = first; at < first + width; ++at) {
        const source: number = from.points[at]!;
        if (from.weights[at]! > 0 && !sources.includes(source))
          sources.push(source);
      }
      return sources;
    },
  );
  const heirsOf = (point: number): readonly number[] => origins.flatMap(
    (one, heir) => (one.length === 1 && one[0] === point ? [heir] : []),
  );
  const heirs: readonly (readonly number[])[] = points.map(heirsOf);
  const kept: ICarried | null = heirs.every((one) => one.length > 0)
    ? { points: heirs.map((one) => one[0]!), weights }
    : null;
  if (points.length === 1 && kept) return kept;

  const all: readonly (readonly number[])[] = listCells(before);
  const around: readonly (readonly number[])[] = all.filter((cell) =>
    points.every((point) => cell.includes(point)),
  );
  const near: readonly (readonly number[])[] = around.length
    ? around
    : all.filter((cell) => points.some((point) => cell.includes(point)));
  const cells: readonly (readonly number[])[] = listCells(after);
  const made: readonly (readonly number[])[] = cells.map((cell) => [
    ...new Set(cell.flatMap((corner) => origins[corner]!)),
  ]);
  const lasts = (cell: readonly number[]): boolean =>
    cells.some(
      (one, index) => one.every((corner) => origins[corner]!.length === 1) && made[index]!.length === cell.length && made[index]!.every((
        point,
      ) => cell.includes(point)),
    );
  // The points of a site that spans several cells hold together through the others of these cells.
  const joints: readonly (readonly number[])[] = around.length
    ? heirs
    : [...new Set(near.flat())].map(heirsOf);
  if (kept && joints.every((one) => one.length === 1) && near.every(lasts))
    return kept;

  const place: readonly number[] = [0, 1, 2].map((axis) =>
    points.reduce(
      (sum, point, index) => sum + weights[index]! * before.rest[3 * point + axis]!,
      0,
    ),
  );
  let best: ICarried | null = null;
  let deepest: number = -Infinity;
  for (const [index, cell] of cells.entries()) {
    if (!near.some((one) => made[index]!.every((point) => one.includes(point))))
      continue;
    const found: readonly number[] | null = weighLooseCell(after, cell, place);
    const least: number = found ? Math.min(...found) : -Infinity;
    if (!found || least <= deepest) continue;
    deepest = least;
    best = { points: cell, weights: found };
  }
  if (!best) return null;
  // Rank cells by all signed shares, including the zeros on a boundary.
  // Only the actual support defines the neighbours and survives a later cut.
  const support: number[] = [];
  const inside: number[] = [];
  let total: number = 0;
  for (const [i, share] of best.weights.entries()) {
    if (share > 0) {
      support.push(best.points[i]!);
      inside.push(share);
      total += share;
    }
  }
  return { points: support, weights: inside.map((share) => share / total) };
}

function listCells(
  { cells, size }: ILooseShape,
): readonly (readonly number[])[] {
  return Array.from({ length: cells.length / size }, (_, cell) =>
    Array.from(
      { length: size },
      (_corner, corner) => cells[size * cell + corner]!,
    ),
  );
}
