import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/** Side of another part on which the skin of a part shows, by their order in the composition. It is 1 outside of it, and -1 within a body from which the part is taken. */
export function tellLoftSides(
  tree: ILoftComposition,
): readonly (readonly (1 | -1)[])[] {
  const sides: (1 | -1)[][] = [];
  (function visit(node: ILoftComposition): number[] {
    if (node.type === "part") return [sides.push([]) - 1];
    const groups: number[][] = node.children.map(visit);
    groups.forEach((group, i) => groups.forEach((others, j) => {
      if (i !== j)
        for (const one of group)
        for (const other of others)
        sides[one]![other] = node.type === "difference" && j === 0 ? -1 : 1;
    }));
    return groups.flat();
  })(tree);
  return sides;
}
