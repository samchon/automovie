import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";
import type { IMassSolution } from "./IMassSolution";
import { equalMassRow } from "./equalMassRow";
import { solveMassProgram } from "./solveMassProgram";

/**
 * Solve a program whose wishes cannot all be met.
 *
 * The ranks are taken in their order. Each gets the least sum of weight times squared
 * miss that the rows and the stronger ranks leave, and what it reached is then fixed.
 * The goal comes last. That sum is strictly convex in the wished sums, so what is
 * fixed is the only best answer of its rank.
 */
export function rankMassWishes(program: IMassProgram): IMassSolution {
  const ranks: readonly number[] = [...new Set(program.wishes.map(({ rank }) => rank ?? Infinity))].sort(
    (a, b) => a - b,
  );
  const rows: IMassRow[] = [...program.rows];
  for (const rank of ranks) {
    const wishes = program.wishes.filter(
      (wish) => (wish.rank ?? Infinity) === rank,
    );
    const best: IMassSolution = solveMassProgram({
      units: program.units,
      rows,
      size: Math.max(...wishes.map(({ unit }) => unit)),
      squares: wishes.map(({ on, value, weight }) => ({ on, value, weight })),
    });
    if (best.type !== "solved") return best;
    for (const { on, unit } of wishes)
      rows.push(equalMassRow(on, on.reduce((sum, [unknown, factor]) => sum + factor * best.values[unknown]!, 0), unit));
  }
  return solveMassProgram({ ...program, rows });
}
