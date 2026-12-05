import type { IAutoMovieLoftSectionSourceFamily } from "@automovie/interface";

/**
 * Tell whether a family defines whole phase functions.
 *
 * It needs eight native second-order inputs or complete second-order basis
 * rows.
 */
export function family(value: IAutoMovieLoftSectionSourceFamily): boolean {
  if (value.kind === "basis")
    return (
      value.order > 0 &&
      value.rows.length === 3 &&
      value.rows.every(
        (row: readonly number[]): boolean => row.length === 2 * value.order,
      )
    );
  return (
    value.kind === "native" &&
    value.inputs !== null &&
    value.inputs.extents.length === 4 &&
    value.inputs.shoulders.length === 4 &&
    [...value.inputs.extents, ...value.inputs.shoulders].every(
      (jet: readonly number[], q: number): boolean =>
        jet.length === 3 && jet[0]! > 0 && (q < 4 || jet[0]! < 1),
    )
  );
}
