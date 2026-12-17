import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { IModelRow } from "./IModelRow";
import { createModelError } from "./createModelError";

/** Refuse a row no values left to its dimensions can meet. */
export function refuseModelRow(
  family: string,
  row: IModelRow,
  values: Readonly<Record<string, number>>,
): IAutoMovieArchetypeError {
  const names: string[] = row.terms.map(
    ([name]: readonly [string, number]): string => name,
  );
  const sum: string = row.terms
    .map(
      ([name, coefficient]: readonly [string, number]): string =>
        `${coefficient} ${name}`,
    )
    .join(" + ");
  return createModelError({
    kind: "parameter",
    archetype: family,
    axis: names.join(", "),
    value: Object.fromEntries(
      names
        .filter((name: string): boolean => Object.hasOwn(values, name))
        .map((name: string): [string, number] => [name, values[name]!]),
    ),
    feasible: {
      kind: "range",
      minimum: Number.isFinite(row.minimum) ? row.minimum : null,
      maximum: Number.isFinite(row.maximum) ? row.maximum : null,
      unit: "",
    },
    reason: `${sum} cannot meet ${row.reason}`,
    fix: `change one of ${names.join(", ")}, or leave one out to fit the others`,
  });
}
