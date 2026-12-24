import type { IMassRow } from "./IMassRow";

/** State that a sum of unknowns has one value. */
export function equalMassRow(
  on: IMassRow["on"],
  value: number,
  unit: number,
): IMassRow {
  return { on, lower: value, upper: value, unit };
}
