import type { ILoftGrid } from "./ILoftGrid";

/**
 * Add parts to the intervals of a loft in which a reading would rise too far above its triangles.
 *
 * A reading follows the normals at the corners of a triangle. It leaves the flat face by at most
 * a sixth of the greatest product, over the edges, of an edge with the turn of the unit normal along it.
 * That is never more than a third of the edge, so shorter edges always bring it down.
 *
 * @param limit Farthest that a reading may stand off its triangle. Without a positive limit nothing is divided.
 * @param measured Receives the rise of the triangles that survive coincident corners.
 * @returns More parts, or null where every triangle keeps the limit.
 */
export function divideLiftedLoftCells(
  { us, vs, positions, normals, strips, columns, at }: ILoftGrid,
  parts: { readonly stations: readonly number[]; readonly phases: readonly number[] },
  limit: number,
  measured?: { rise: number },
): { stations: number[]; phases: number[] } | null {
  if (limit <= 0 && !measured) return null;
  const lift = (one: number, other: number): number => {
    const a: number = 3 * one;
    const b: number = 3 * other;
    const turn: number =
      (normals[a]! - normals[b]!) * (positions[a]! - positions[b]!) +
      (normals[a + 1]! - normals[b + 1]!) * (positions[a + 1]! - positions[b + 1]!) +
      (normals[a + 2]! - normals[b + 2]!) * (positions[a + 2]! - positions[b + 2]!);
    return Math.abs(turn) / 6;
  };
  const same = (a: number, b: number): boolean => a === b || (
    positions[3 * a] === positions[3 * b] &&
    positions[3 * a + 1] === positions[3 * b + 1] &&
    positions[3 * a + 2] === positions[3 * b + 2]
  );
  const along: Float64Array = new Float64Array(parts.stations.length);
  const round: Float64Array = new Float64Array(parts.phases.length);
  // A gap in the strip or column indices separates the normals at a crease.
  const lower: Float64Array = new Float64Array(columns.length);
  let previous: number = -Infinity;
  let rise: number = 0;
  let most: number = 0;
  for (const r of strips) {
    // Before the first ring lies a tip. A ring at the start of an interval ends the one before.
    const e: number = r >= 0 ? us[r]![0] : us[0]![0] - (us[0]![1] === 0 ? 1 : 0);
    let next: number = -Infinity;
    let right: number = 0;
    for (let i: number = 0; i < columns.length; ++i) {
      const c: number = columns[i]!;
      const j: number = vs[c]![0];
      const here: number = at(r, c);
      const beside: number = at(r, c + 1);
      const across: number = at(r + 1, c + 1);
      const behind: number = at(r + 1, c);
      const diagonal: number = lift(here, across);
      const left: number = c === next ? right : lift(here, behind);
      const top: number = r === previous + 1 ? lower[i]! : lift(here, beside);
      const bottom: number = lift(behind, across);
      right = lift(beside, across);
      lower[i] = bottom;
      next = c + 1;
      along[e] = Math.max(along[e]!, diagonal, left, right);
      round[j] = Math.max(round[j]!, diagonal, top, bottom);
      most = Math.max(most, along[e]!, round[j]!);
      // Refinement uses every edge. Only a surviving triangle can raise
      // the search bound. Reversing all normals leaves absolute turns intact.
      if (measured) {
        if ((diagonal > rise || top > rise || right > rise) &&
            !same(here, beside) && !same(beside, across) && !same(across, here)) {
          if (diagonal > rise) rise = diagonal;
          if (top > rise) rise = top;
          if (right > rise) rise = right;
        }
        if ((diagonal > rise || left > rise || bottom > rise) &&
            !same(here, across) && !same(across, behind) && !same(behind, here)) {
          if (diagonal > rise) rise = diagonal;
          if (left > rise) rise = left;
          if (bottom > rise) rise = bottom;
        }
      }
    }
    previous = r;
  }
  if (measured) measured.rise = rise;
  const divide = (counts: readonly number[], lifts: Float64Array): number[] => counts.map((count, i) =>
    lifts[i]! > limit ? Math.max(count + 1, Math.floor(count * Math.min(2, Math.sqrt(lifts[i]! / limit)))) : count);
  return limit > 0 && most > limit && most < Infinity
    ? { stations: divide(parts.stations, along), phases: divide(parts.phases, round) }
    : null;
}
