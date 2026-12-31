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
 * @returns A transfer for all the sites of this block. It gives null where the material was lost.
 */
export function carryLooseSite(
  before: ILooseShape,
  after: ILooseShape,
  { points: count, from }: ILooseBlock,
  width: number,
): (site: ICarried) => ICarried | null {
  // A source contributes to every incident cell of its descendants. Only
  // a descendant with that source alone can carry a point unchanged.
  const origins: number[][] = [];
  const pure = new Map<number, number[]>();
  const byFirst = new Map<number, number[]>();
  let empty = false;
  if (from)
    for (let point = 0; point < count; ++point) {
      const first: number = width * point;
      const sources: number[] = [];
      for (let at: number = first; at < first + width; ++at) {
        const source: number = from.points[at]!;
        if (from.weights[at]! > 0 && !sources.includes(source))
          sources.push(source);
      }
      origins.push(sources);
      if (!sources.length) {
        empty = true;
        continue;
      }
      // A candidate whose origins all lie in one neighbourhood must
      // have its first origin there. Index each descendant only once.
      const firstSource = sources[0]!;
      const group = byFirst.get(firstSource);
      if (group) group.push(point);
      else byFirst.set(firstSource, [point]);
      if (sources.length !== 1) continue;
      const source = sources[0]!;
      const list = pure.get(source);
      if (list) list.push(point);
      else pure.set(source, [point]);
    }
  const heirsOf = (point: number): readonly number[] =>
    from ? pure.get(point) ?? [] : point < count ? [point] : [];
  return ({ points, weights }) => {
    if (!from && points.length === 1 && points[0]! < count) return { points, weights };
    const heirs: readonly (readonly number[])[] = points.map(heirsOf);
    const kept: ICarried | null = heirs.every((one) => one.length > 0)
      ? { points: heirs.map((one) => one[0]!), weights }
      : null;
    if (points.length === 1 && kept) return kept;

    const all: readonly (readonly number[])[] = listCells(before, points);
    const around: readonly (readonly number[])[] = all.filter((cell) =>
      points.every((point) => cell.includes(point)),
    );
    const near: readonly (readonly number[])[] = around.length
      ? around
      : all.filter((cell) => points.some((point) => cell.includes(point)));
    const neighbourhood = new Set(near.flat());
    const descendants: number[] = [];
    if (from && !empty && after.incident)
      for (const source of neighbourhood)
        for (const point of byFirst.get(source) ?? [])
          if (origins[point]!.every((origin) => neighbourhood.has(origin))) descendants.push(point);
    // A surviving cell and a candidate for a cut must both come entirely
    // from one old cell near the site. Preserve source order on depth ties.
    const cells = listCells(after, empty ? undefined : from ? descendants : [...neighbourhood]);
    const made = cells.map((cell) => [
      ...new Set(from ? cell.flatMap((corner) => origins[corner]!) : cell),
    ]);
    const lasts = (cell: readonly number[]): boolean =>
      cells.some(
        (one, index) => (!from || one.every((corner) => origins[corner]!.length === 1)) && made[index]!.length === cell.length && made[index]!.every((
          point,
        ) => cell.includes(point)),
      );
    // The points of a site that spans several cells hold together through the others of these cells.
    const joints: readonly (readonly number[])[] = around.length
      ? heirs
      : [...neighbourhood].map(heirsOf);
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
  };
}

function listCells(
  { cells, size, incident }: ILooseShape,
  points?: readonly number[],
): readonly (readonly number[])[] {
  const starts = points && incident?.(points);
  return Array.from({ length: starts?.length ?? cells.length / size }, (_, cell) =>
    Array.from(
      { length: size },
      (_corner, corner) => cells[(starts ? starts[cell]! : size * cell) + corner]!,
    ),
  );
}
