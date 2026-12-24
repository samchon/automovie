import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";

/** State that an unknown of a program has a value. */
export function fixMassUnknown({ units }: Pick<IMassProgram, "units">, unknown: number, value: number): IMassRow {
  return { on: [[unknown, 1]], lower: value, upper: value, unit: units[unknown]! };
}
