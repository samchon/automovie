import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";

export function rootXpbdArticulationForest(
  node: AutoMovieCoreXpbdArticulation.INode,
): AutoMovieCoreXpbdArticulation.INode {
  let top: AutoMovieCoreXpbdArticulation.INode = node;
  while (top.parent !== undefined) top = top.parent;
  return top;
}
