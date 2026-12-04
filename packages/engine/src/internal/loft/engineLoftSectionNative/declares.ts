import type { IDeclaresInputs } from "./IDeclaresInputs";

/*
 * A source declaring touch offsets, splits or split lists is read as its chain.
 */
export function declares(inputs: IDeclaresInputs): boolean {
  return (
    inputs.touch !== undefined ||
    inputs.splits !== undefined ||
    inputs.pieces !== undefined
  );
}
