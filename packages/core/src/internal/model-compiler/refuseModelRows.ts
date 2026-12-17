import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelConstraint,
} from "@automovie/interface";

import { createModelError } from "./createModelError";

/** Refuse rows that no values left to their dimensions can meet together. */
export function refuseModelRows(
  family: string,
  rows: ReadonlySet<IAutoMovieModelConstraint>,
  values: Readonly<Record<string, number>>,
): IAutoMovieArchetypeError {
  const list: IAutoMovieModelConstraint[] = [...rows];
  const names: string[] = [
    ...new Set(
      list.flatMap((row: IAutoMovieModelConstraint): string[] =>
        Object.keys(row.terms),
      ),
    ),
  ];
  const only: IAutoMovieModelConstraint | undefined =
    list.length === 1 ? list[0] : undefined;
  return createModelError({
    kind: "parameter",
    archetype: family,
    axis: names.join(", "),
    value: Object.fromEntries(
      names
        .filter((name: string): boolean => Object.hasOwn(values, name))
        .map((name: string): [string, number] => [name, values[name]!]),
    ),
    feasible:
      only === undefined
        ? null
        : {
            kind: "range",
            minimum: only.minimum ?? null,
            maximum: only.maximum ?? null,
            unit: "",
          },
    reason: list
      .map(
        (row: IAutoMovieModelConstraint): string =>
          `${Object.entries(row.terms)
            .map(([name, value]: [string, number | undefined]): string => `${value} ${name}`)
            .join(" + ")} must meet "${row.reason}"`,
      )
      .join(", and "),
    fix: `change one of ${names.join(", ")}, or leave one out to fit the others`,
  });
}
