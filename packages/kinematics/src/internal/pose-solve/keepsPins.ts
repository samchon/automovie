import type { IPoseState } from "./IPoseState";

/** A correction of the pin position must preserve its held attitude too. */
export function keepsPins(before: IPoseState, after: IPoseState): boolean {
  // Three coordinates give a displacement. The declared turn limits
  // apply separately to the components of the relative rotation vector.
  const misses = (state: IPoseState): Map<number, number> => {
    const values = new Map<number, number>();
    for (const rank of state.rows)
      for (const row of rank) {
        if (row.statement < 0 || row.ask?.type !== "hold" || row.ask.surfaces !== null ||
          row.lower !== row.upper || row.implied) continue;
        const axis = row.unit === "m" ? 0 : row.unit !== "deg" ? -1 :
          row.part === "turnX" ? 1 : row.part === "turnY" ? 2 : row.part === "turnZ" ? 3 : -1;
        if (axis < 0) continue;
        const key = row.statement * 4 + axis;
        values.set(key, (values.get(key) ?? 0) + row.lower * row.lower);
      }
    return values;
  };
  const next = misses(after);
  for (const [key, square] of misses(before))
    if (square <= 1 && !((next.get(key) ?? Infinity) <= 1)) return false;
  return true;
}
