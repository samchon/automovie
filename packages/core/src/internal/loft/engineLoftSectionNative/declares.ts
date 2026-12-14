import type { IDeclaresInputs } from "./IDeclaresInputs";

/**
 * Tell whether a source is a chain.
 *
 * A chain declares touch offsets, splits or split lists.
 */
export function declares(inputs: IDeclaresInputs): boolean {
  return (
    inputs.touch !== undefined ||
    inputs.splits !== undefined ||
    inputs.pieces !== undefined
  );
}
