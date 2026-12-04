import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { prepareBuildXpbdArticulationTree } from "./prepareBuildXpbdArticulationTree";

/**
 * The world's forest: each joint whose child is dynamic, has no parent edge
 * yet and lies in another tree than its parent becomes a tree edge.
 * Parameter joints: The world's joints, in creation order.
 * Returns: The forest's nodes and the joints outside it.
 */
export function buildXpbdArticulationForest(joints: readonly AutoMovieEngineXpbdJoint[]): AutoMovieEngineXpbdArticulation.IForest {
  const nodes: AutoMovieEngineXpbdArticulation.INode[] = [];
  const byHandle: (AutoMovieEngineXpbdArticulation.INode | undefined)[] = [];
  const loops: AutoMovieEngineXpbdJoint[] = [];
  function nodeOf(body: AutoMovieEngineXpbdBody): AutoMovieEngineXpbdArticulation.INode {
    const known: AutoMovieEngineXpbdArticulation.INode | undefined = byHandle[body.handle];
    if (known !== undefined) return known;
    const created: AutoMovieEngineXpbdArticulation.INode = { body, children: [] };
    byHandle[body.handle] = created;
    nodes.push(created);
    return created;
  }
  for (const joint of joints) {
    const child: AutoMovieEngineXpbdArticulation.INode = nodeOf(joint.child);
    const parent: AutoMovieEngineXpbdArticulation.INode = nodeOf(joint.parent);
    if (
      !joint.child.dynamic ||
      child.edge !== undefined ||
      root(child) === root(parent)
    ) {
      loops.push(joint);
      continue;
    }
    child.edge = joint;
    child.parent = parent;
    parent.children.push(child);
  }
  const roots: AutoMovieEngineXpbdArticulation.INode[] = [];
  const rootsByHandle: (AutoMovieEngineXpbdArticulation.INode | undefined)[] = [];
  for (const node of nodes) {
    if (node.parent !== undefined) continue;
    roots.push(node);
    node.readTree = prepareBuildXpbdArticulationTree(node);
    const pending: AutoMovieEngineXpbdArticulation.INode[] = [node];
    while (pending.length > 0) {
      const member: AutoMovieEngineXpbdArticulation.INode = pending.pop()!;
      rootsByHandle[member.body.handle] = node;
      for (const child of member.children) pending.push(child);
    }
  }
  return { nodes, roots, rootsByHandle, loops };
}

function root(node: AutoMovieEngineXpbdArticulation.INode): AutoMovieEngineXpbdArticulation.INode {
  let top: AutoMovieEngineXpbdArticulation.INode = node;
  while (top.parent !== undefined) top = top.parent;
  return top;
}
