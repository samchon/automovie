import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import type { ILeafPart } from "./ILeafPart";

/** The miss of a leaf that was not asked or could not be measured. */
const OPEN: IEnclosed = {
  least: 0,
  most: Infinity,
  first: Infinity,
  last: Infinity,
};

/** Read the miss of each leaf from what is known of all of them. */
export function readParts(
  numbers: ReadonlyMap<IPredicateLeaf, number>,
  parts: readonly (ILeafPart | null)[],
): (leaf: IPredicateLeaf) => IEnclosed {
  return (leaf) => {
    const part: ILeafPart | null | undefined = parts[numbers.get(leaf)!];
    return part && part.missing === null ? part.miss : OPEN;
  };
}
