import type { IHumanSkinNode } from "../IHumanSkinNode";

/**
 * Track material orientation through the authored operation tree.
 *
 * A second subtraction restores the original orientation. A part used
 * with both orientations needs the occurrence from the actual section.
 */
export function humanLiningParts(assembly: IHumanSkinNode): ReadonlySet<string> {
  const added: Set<string> = new Set();
  const removed: Set<string> = new Set();
  function visit(node: IHumanSkinNode, cut: boolean, paired: boolean): void {
    if (typeof node === "string") {
      const names: Set<string> = cut ? removed : added;
      names.add(node);
      if (paired) names.add(node + ".right");
    } else if (node.type === "pair") visit(node.child, cut, true);
    else node.children.forEach((child, index) =>
      visit(child, cut !== (node.type === "difference" && index > 0), paired));
  }
  visit(assembly, false, false);
  for (const name of added) removed.delete(name);
  return removed;
}
