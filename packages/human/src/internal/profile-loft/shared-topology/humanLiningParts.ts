import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanSkinNode } from "../IHumanSkinNode";

type Node = IHumanSkinNode | AutoMovieGeometryLoftAssembly.INode;

/**
 * Track material orientation through the authored operation tree.
 *
 * A second subtraction restores the original orientation. A part used
 * with both orientations needs the occurrence from the actual section.
 */
export function humanLiningParts(assembly: Node): ReadonlySet<string> {
  const added: Set<string> = new Set();
  const removed: Set<string> = new Set();
  function visit(node: Node, cut: boolean, paired: boolean): void {
    if (typeof node === "string" || node.type === "part") {
      const name = typeof node === "string" ? node : node.name;
      const names: Set<string> = cut ? removed : added;
      names.add(name);
      if (paired) names.add(name + ".right");
    } else if (node.type === "pair") visit(node.child, cut, true);
    else node.children.forEach((child, index) =>
      visit(child, cut !== (node.type === "difference" && index > 0), paired));
  }
  visit(assembly, false, false);
  for (const name of added) removed.delete(name);
  return removed;
}
