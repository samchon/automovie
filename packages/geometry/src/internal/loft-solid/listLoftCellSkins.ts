import type { ILoftCellSkin } from "./ILoftCellSkin";
import type { ILoftComposition } from "./ILoftComposition";

/**
 * Skins of a composition in a cell, and the widest round between them.
 *
 * What a round as wide as the cell joins is one skin there, and only a narrower round, or
 * none, leaves a crease between two. Each part is numbered once.
 */
export function listLoftCellSkins(
  tree: ILoftComposition, size: number, placeOf: (part: ILoftComposition.IPart) => number,
): { readonly skins: readonly ILoftCellSkin[]; readonly round: number } {
  const skins: ILoftCellSkin[] = [];
  let round: number = 0;
  const visit = (node: ILoftComposition, within: number[] | null): void => {
    let places: number[] | null = within;
    if (!within && (node.type === "part" || node.radius >= size)) {
      places = [];
      skins.push({ tree: node, places });
    }
    if (node.type === "part") {
      places!.push(placeOf(node));
      return;
    }
    if (!places) round = Math.max(round, node.radius);
    for (const child of node.children) visit(child, places);
  };
  visit(tree, null);
  return { skins, round };
}
