import type { ILoftArrangement } from "./ILoftArrangement";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";

/** Give every part of an arrangement its solid. */
export function loftArrangedParts(
  tree: ILoftArrangement,
  solidOf: (sketch: ILoftSolidSketch) => ILoftSolid,
): ILoftComposition {
  if (tree.type === "part")
    return { type: "part", name: tree.name, solid: solidOf(tree.sketch), frame: tree.frame, root: 0 };
  return { ...tree, children: tree.children.map((child) => loftArrangedParts(child, solidOf)) };
}
