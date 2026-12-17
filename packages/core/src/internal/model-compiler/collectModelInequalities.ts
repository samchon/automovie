import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { IModelInequality } from "./IModelInequality";
import type { IModelRange } from "./IModelRange";
import { MODEL_ROW_SMALL_TERM } from "./MODEL_ROW_SMALL_TERM";

/**
 * The rows this variant has over its open dimensions, with the ranges of the
 * dimensions they couple. A row with one value for both ends is an equality.
 *
 * @param values The dimensions already known.
 * @param open The range of every dimension still open.
 */
export function collectModelInequalities(
  constraints: readonly IAutoMovieModelConstraint[],
  values: Readonly<Record<string, number>>,
  open: ReadonlyMap<string, IModelRange>,
): IModelInequality[] {
  const system: IModelInequality[] = [];
  const coupled: Set<string> = new Set();
  for (const row of constraints) {
    const terms: Map<string, number> = new Map();
    let known: number = 0;
    let absent: boolean = false;
    for (const [name, coefficient] of Object.entries(row.terms)) {
      if (coefficient === undefined) continue;
      if (Object.hasOwn(values, name)) known += coefficient * values[name]!;
      else if (!open.has(name)) absent ||= coefficient !== 0;
      else if (Math.abs(coefficient) > MODEL_ROW_SMALL_TERM)
        terms.set(name, coefficient);
    }
    // A dimension the variant lacks, or one just refused, leaves no row.
    if (absent) continue;
    const rows: ReadonlySet<IAutoMovieModelConstraint> = new Set([row]);
    const equality: boolean =
      row.minimum !== undefined && row.minimum === row.maximum;
    if (row.minimum !== undefined)
      system.push({ equality, terms, constant: known - row.minimum, rows });
    if (row.maximum !== undefined && !equality)
      system.push({
        equality,
        terms: new Map(
          [...terms].map(([name, value]: [string, number]): [string, number] => [
            name,
            -value,
          ]),
        ),
        constant: row.maximum - known,
        rows,
      });
    for (const name of terms.keys()) coupled.add(name);
  }
  const rows: ReadonlySet<IAutoMovieModelConstraint> = new Set();
  for (const name of coupled) {
    const { lower, upper } = open.get(name)!;
    system.push(
      { equality: false, terms: new Map([[name, 1]]), constant: -lower, rows },
      { equality: false, terms: new Map([[name, -1]]), constant: upper, rows },
    );
  }
  return system;
}
