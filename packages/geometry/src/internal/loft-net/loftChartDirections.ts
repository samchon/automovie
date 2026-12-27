import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/** One orientation per occurrence in the same order as the owner numbers. */
export function loftChartDirections(tree: ILoftComposition): boolean[] {
  const directions: boolean[] = [];
  const visit = (node: ILoftComposition): void => {
    if (node.type === "part") directions.push(node.solid.reversed ?? false);
    else node.children.forEach(visit);
  };
  visit(tree);
  return directions;
}
