import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

export function rootXpbdArticulationForest(node: AutoMovieEngineXpbdArticulation.INode): AutoMovieEngineXpbdArticulation.INode {
  let top: AutoMovieEngineXpbdArticulation.INode = node;
  while (top.parent !== undefined) top = top.parent;
  return top;
}
