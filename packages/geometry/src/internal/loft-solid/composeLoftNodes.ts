import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftNode } from "./ILoftNode";
import { arrangeLoftNodes } from "./arrangeLoftNodes";
import { createLoftSolids } from "./createLoftSolids";
import { loftArrangedParts } from "./loftArrangedParts";

/**
 * Loft every part of a tree and set it at its places. All places of a part share one loft.
 *
 * @param view Frame from which all places are seen.
 */
export function composeLoftNodes(
  tree: ILoftNode,
  view: ILoftFrame | null,
): ILoftComposition {
  return loftArrangedParts(arrangeLoftNodes(tree, view), createLoftSolids(false));
}
