import type { IAutoMovieCountedGroup } from "@automovie/interface";

/** The common envelope and working face need a column at every stated station. */
export function paddleCounts(field: readonly number[]): readonly IAutoMovieCountedGroup.ICount[] {
  return [
    { name: "bristleField", value: field.length, least: 1, reason: "A paddle has a column of pins." },
    ...field.map((value, index) => ({
      name: `bristleField.${index}`, value, least: 1, reason: "Each column has at least one pin.",
    })),
  ];
}
