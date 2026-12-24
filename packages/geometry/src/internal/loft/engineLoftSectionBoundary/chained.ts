import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";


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
