import type { ILoftArrangement } from "./ILoftArrangement";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { placeBeyondLoft } from "./placeBeyondLoft";

/** Give every part of an arrangement its solid and exterior winding anchor. */
export function loftArrangedParts(
  tree: ILoftArrangement,
  solidOf: (sketch: ILoftSolidSketch) => ILoftSolid,
): ILoftComposition {
  if (tree.type === "part") {
    const solid: ILoftSolid = solidOf(tree.sketch);
    return {
      type: "part",
      name: tree.name,
      solid,
      frame: tree.frame,
      root: 0,
      middle: placeBeyondLoft(solid),
    };
  }
  return { ...tree, children: tree.children.map((child) => loftArrangedParts(child, solidOf)) };
}
