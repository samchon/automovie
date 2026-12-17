import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { IModelInequality } from "./IModelInequality";
import type { IModelRange } from "./IModelRange";

/**
 * The rows this variant has, as inequalities over its open dimensions, with the
 * ranges of the dimensions they couple.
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
    const terms: [string, number][] = [];
    let known: number = 0;
    let absent: boolean = false;
    for (const [name, coefficient] of Object.entries(row.terms)) {
      if (coefficient === undefined || coefficient === 0) continue;
      if (open.has(name)) terms.push([name, coefficient]);
      else if (Object.hasOwn(values, name)) known += coefficient * values[name]!;
      else absent = true;
    }
    // A dimension the variant lacks, or one just refused, leaves no row.
    if (absent) continue;
    const rows: ReadonlySet<IAutoMovieModelConstraint> = new Set([row]);
    if (row.minimum !== undefined)
      system.push({
        terms: new Map(terms),
        constant: known - row.minimum,
        rows,
      });
    if (row.maximum !== undefined)
      system.push({
        terms: new Map(
          terms.map(([name, value]: [string, number]): [string, number] => [
            name,
            -value,
          ]),
        ),
        constant: row.maximum - known,
        rows,
      });
    for (const [name] of terms) coupled.add(name);
  }
  for (const name of coupled) {
    const { lower, upper } = open.get(name)!;
    const rows: ReadonlySet<IAutoMovieModelConstraint> = new Set();
    system.push({ terms: new Map([[name, 1]]), constant: -lower, rows });
    system.push({ terms: new Map([[name, -1]]), constant: upper, rows });
  }
  return system;
}
