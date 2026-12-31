import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftStand } from "./ILoftStand";
import { listLoftStandsFromParts } from "./listLoftStandsFromParts";

/** Chart every part of a composition, in the order in which a contoured mesh counts its owners. */
export function listLoftStands(tree: ILoftComposition): ILoftStand[] {
  const parts: ILoftComposition.IPart[] = [];
  (function visit(node: ILoftComposition): void {
    if (node.type !== "part") {
      for (let i: number = 0; i < node.children.length; ++i)
        visit(node.children[i]!);
      return;
    }
    parts.push(node);
  })(tree);
  return listLoftStandsFromParts(parts);
}
