import type { IAutoMovieLoftViewRead } from "@automovie/interface";

/*
 * Inputs declaring touch offsets or splits belong to a chain.
 */
export function chained(
  inputs: IAutoMovieLoftViewRead.IJets | null | undefined,
): boolean {
  return (
    inputs !== null &&
    inputs !== undefined &&
    (inputs.touch !== undefined ||
      inputs.splits !== undefined ||
      inputs.pieces !== undefined)
  );
}
