import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import { prepareBuildXpbdArticulationTree } from "./prepareBuildXpbdArticulationTree";
import { rootXpbdArticulationForest } from "./rootXpbdArticulationForest";

/**
 * The world's forest: each joint whose child is dynamic, has no parent edge
 * yet and lies in another tree than its parent becomes a tree edge.
 * @param joints The world's joints, in creation order.
 * @returns The forest's nodes and the joints outside it.
 */
export function buildXpbdArticulationForest(
  joints: readonly AutoMovieCoreXpbdJoint[],
): AutoMovieCoreXpbdArticulation.IForest {
  const nodes: AutoMovieCoreXpbdArticulation.INode[] = [];
  const byHandle: (AutoMovieCoreXpbdArticulation.INode | undefined)[] = [];
  const loops: AutoMovieCoreXpbdJoint[] = [];
  function nodeOf(
    body: AutoMovieCoreXpbdBody,
  ): AutoMovieCoreXpbdArticulation.INode {
    const known: AutoMovieCoreXpbdArticulation.INode | undefined = byHandle[body.handle];
    if (known !== undefined) return known;
    const created: AutoMovieCoreXpbdArticulation.INode = {
      body,
      children: [],
    };
    byHandle[body.handle] = created;
    nodes.push(created);
    return created;
  }
  for (const joint of joints) {
    const child: AutoMovieCoreXpbdArticulation.INode = nodeOf(joint.child);
    const parent: AutoMovieCoreXpbdArticulation.INode = nodeOf(joint.parent);
    if (
      !joint.child.dynamic ||
      child.edge !== undefined ||
      rootXpbdArticulationForest(child) === rootXpbdArticulationForest(parent)
    ) {
      loops.push(joint);
      continue;
    }
    child.edge = joint;
    child.parent = parent;
    parent.children.push(child);
  }
  const roots: AutoMovieCoreXpbdArticulation.INode[] = [];
  const rootsByHandle: (AutoMovieCoreXpbdArticulation.INode | undefined)[] = [];
  for (const node of nodes) {
    if (node.parent !== undefined) continue;
    roots.push(node);
    node.readTree = prepareBuildXpbdArticulationTree(node);
    const pending: AutoMovieCoreXpbdArticulation.INode[] = [node];
    while (pending.length > 0) {
      const member: AutoMovieCoreXpbdArticulation.INode = pending.pop()!;
      rootsByHandle[member.body.handle] = node;
      for (const child of member.children) pending.push(child);
    }
  }
  return { nodes, roots, rootsByHandle, loops };
}
