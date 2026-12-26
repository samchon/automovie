import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/** Width of the join between every two parts of a composition, by their order in it. */
export function measureLoftJoins(tree: ILoftComposition): readonly (readonly number[])[] {
  const widths: number[][] = [];
  (function visit(node: ILoftComposition): number[] {
    if (node.type === "part") return [widths.push([]) - 1];
    const groups: number[][] = node.children.map(visit);
    groups.forEach((group, i) => {
      for (const one of group)
        for (const other of groups.slice(0, i).flat()) {
          widths[one]![other] = node.radius;
          widths[other]![one] = node.radius;
        }
    });
    return groups.flat();
  })(tree);
  return widths;
}
