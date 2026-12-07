import type { ITree as IHumanArmConnectTree } from "./ITree";

/**
 * A tree's states from one to its root.
 */
export function branch(tree: IHumanArmConnectTree, from: number): number[][] {
  const out: number[][] = [];
  for (let i: number = from; i >= 0; i = tree.nodes[i]!.parent)
    out.push(tree.nodes[i]!.q);
  return out;
}
