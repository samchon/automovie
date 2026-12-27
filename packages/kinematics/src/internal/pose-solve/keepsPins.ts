import type { IPoseState } from "./IPoseState";

/** Check the measured distances again after taking a nonlinear step. */
export function keepsPins(before: IPoseState, after: IPoseState): boolean {
  const distances = (state: IPoseState): Map<number, number> => {
    const values = new Map<number, number>();
    for (const rank of state.rows)
      for (const row of rank)
        if (row.statement >= 0 && row.ask?.type === "hold" && row.ask.surfaces === null &&
          row.unit === "m" && row.lower === row.upper && !row.implied)
          values.set(row.statement, (values.get(row.statement) ?? 0) + row.lower * row.lower);
    return values;
  };
  const next = distances(after);
  for (const [statement, square] of distances(before))
    if (square <= 1 && !((next.get(statement) ?? Infinity) <= 1)) return false;
  return true;
}
