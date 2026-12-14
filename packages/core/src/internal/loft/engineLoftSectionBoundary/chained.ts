import type { IAutoMovieLoftViewRead } from "@automovie/interface";

/**
 * Tell whether inputs declare touch offsets or splits, which belong to a chain.
 */
export function chained(inputs: IAutoMovieLoftViewRead.IJets): boolean {
  return (
    inputs.touch !== undefined ||
    inputs.splits !== undefined ||
    inputs.pieces !== undefined
  );
}
