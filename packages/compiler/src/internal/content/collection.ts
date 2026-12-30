import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

import { finding } from "../diagnostics";

/** The greatest length of a JavaScript array. */
const CAPACITY = 0xffff_ffff;

/** Plan the members of an independent collection before asking for any declaration. */
export function collection<T>(
  count: number,
  least: number,
  most: number,
  build: (index: number) => T,
): IAutoMovieResult<readonly T[], IAutoMovieCompilerFinding> {
  const errors: IAutoMovieCompilerFinding[] = [];
  function admit(
    field: "count" | "least" | "most",
    value: number,
    minimum: number,
    maximum: number,
  ): void {
    if (Number.isSafeInteger(value) && value >= minimum && value <= maximum) return;
    errors.push({
      ...finding("range", [field], [], value, `An integer from ${minimum} to ${maximum}.`,
        "Each declaration needs a whole index within the collection.",
        `Set ${field} to a whole number in range.`),
      producer: "compiler.collection",
      feasible: { kind: "range", minimum, maximum, whole: true, unit: "" },
    });
  }
  admit("least", least, 0, CAPACITY);
  admit("most", most, errors.length ? 0 : least, CAPACITY);
  if (errors.length) admit("count", count, 0, CAPACITY);
  else admit("count", count, least, most);
  if (errors.length) return { success: false, value: [], errors };
  return { success: true, value: Array.from({ length: count }, (_, index) => build(index)) };
}
