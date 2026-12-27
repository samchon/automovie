import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/** Width of the join between every two parts of a composition, by their order in it. */
export function measureLoftJoins(
  tree: ILoftComposition,
): readonly (readonly number[])[] {
  const widths: number[][] = [];
  (function visit(node: ILoftComposition): number[] {
    if (node.type === "part") return [widths.push([]) - 1];
    const groups: number[][] = node.children.map(visit);
    const before: number[] = [];
    for (const group of groups) {
      for (const one of group)
        for (const other of before) {
          widths[one]![other] = node.radius;
          widths[other]![one] = node.radius;
        }
      for (const one of group) before.push(one);
    }
    return before;
  })(tree);
  return widths;
}
