import type { IMassBreach } from "./IMassBreach";
import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";
import type { IMassSolution } from "./IMassSolution";
import { solveMassProgram } from "./solveMassProgram";

/**
 * Find the least excess by which the rows of one kind have to be passed so that all
 * others can hold.
 *
 * @param states The kind that is relaxed.
 * @param without A kind that is left out.
 * @returns Nothing where even that is not enough.
 */
export function measureMassBreach(
  program: IMassProgram,
  states: IMassRow["states"],
  without?: IMassRow["states"],
): IMassBreach | undefined {
  const relaxed: readonly IMassRow[] = program.rows.filter(
    (row) => row.states === states,
  );
  if (!relaxed.length) return undefined;
  const slack: number = program.units.length;
  const unit: number = Math.max(...relaxed.map((row) => row.unit));
  const rows: IMassRow[] = [
    ...program.rows.filter((row) => row.states !== states && (without === undefined || row.states !== without)),
    ...relaxed.flatMap((row): IMassRow[] => [
      ...(row.upper < Infinity ? [{ ...row, lower: -Infinity, on: [...row.on, [slack, -1] as const] }] : []),
      ...(row.lower > -Infinity ? [{ ...row, upper: Infinity, on: [...row.on, [slack, 1] as const] }] : []),
    ]),
    { on: [[slack, 1]], lower: 0, upper: Infinity, unit },
  ];
  const units: readonly number[] = [...program.units, unit];
  const { type, values }: IMassSolution = solveMassProgram(
    { units, size: 1, squares: [], rows },
    units.map((_, unknown) => Number(unknown === slack)),
  );
  if (type !== "solved") return undefined;
  const excess: number = Math.max(0, values[slack]!);
  return {
    excess,
    pieces: [...new Set(relaxed.flatMap(({ on, lower, upper, piece }) => {
      const sum: number = on.reduce((total, [unknown, factor]) => total + factor * values[unknown]!, 0);
      return piece !== undefined && Math.max(sum - upper, lower - sum) >= excess - ROUNDING * unit ? [piece] : [];
    }))],
  };
}

/** Part of the excess below which a row does not need it, as the solver rounds. */
const ROUNDING: number = 1e-6;
