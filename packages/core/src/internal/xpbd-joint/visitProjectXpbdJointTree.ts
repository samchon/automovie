import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { IProjectXpbdJointTreeVisit } from "./IProjectXpbdJointTreeVisit";
import type { IProjectXpbdJointTreeWaiting } from "./IProjectXpbdJointTreeWaiting";

/**
 * The tree's joints, parents before children.
 */
export function visitProjectXpbdJointTree(
  top: AutoMovieCoreXpbdArticulation.INode,
): IProjectXpbdJointTreeVisit[] {
  const out: IProjectXpbdJointTreeVisit[] = [];
  const stack: IProjectXpbdJointTreeWaiting[] = [{ node: top, above: -1 }];
  while (stack.length !== 0) {
    const { node, above }: IProjectXpbdJointTreeWaiting = stack.pop()!;
    for (const next of node.children) {
      stack.push({ node: next, above: out.length });
      out.push({
        joint: next.edge!,
        parent: node.body,
        child: next.body,
        above,
      });
    }
  }
  return out;
}
