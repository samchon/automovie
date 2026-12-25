import type { ILoftComposition } from "./ILoftComposition";
import { boundLoftSolid } from "./boundLoftSolid";
import { enterLoftFrame } from "./enterLoftFrame";
import { windLoftSolid } from "./windLoftSolid";

/**
 * Leave out of a composition what cannot shape it at one place. Null means that
 * the place is outside.
 *
 * Within the spread around the point, the pruned composition reads the same as
 * the whole one wherever that lies within the limit. Elsewhere both lie beyond
 * the limit on the same side.
 *
 * Each cell of an octree then works with its own shortened composition. The
 * triangles of a part shorten in the same way as the operations, gathered in a
 * single BVH pass into a compact leaf list.
 */
export function pruneLoftComposition(
  tree: ILoftComposition, x: number, y: number, z: number, spread: number, limit: number,
): ILoftComposition | null {
  if (tree.type === "part") {
    if (tree.root === null) return tree;
    const { solid } = tree;
    const [px, py, pz] = enterLoftFrame(tree.frame, x, y, z);
    const reach: number = spread + limit + solid.rise;
    const reach2: number = reach * reach;
    const kept: number[] = [];
    let root: number | null;
    const canFilterLeaves: boolean =
      tree.leaves !== undefined &&
      tree.middle !== undefined &&
      tree.reach !== undefined &&
      tree.reach >= reach &&
      (px - tree.middle.x) ** 2 +
        (py - tree.middle.y) ** 2 +
        (pz - tree.middle.z) ** 2 <=
        (tree.reach - reach) ** 2;
    if (canFilterLeaves) {
      const parentLeaves: Int32Array = tree.leaves!;
      for (let i: number = 0; i < parentLeaves.length; ++i) {
        const leaf: number = parentLeaves[i]!;
        if (boundLoftSolid(solid, leaf, px, py, pz) < reach2) kept.push(leaf);
      }
      root = kept.length === 0 ? null : kept.length === 1 ? kept[0]! : tree.root;
    } else {
      const { nodes } = solid;
      const gather = (node: number): number => {
        if (boundLoftSolid(solid, node, px, py, pz) >= reach2) return -1;
        const first: number = nodes[2 * node]!;
        const second: number = nodes[2 * node + 1]!;
        if (second < 0) {
          kept.push(node);
          return node;
        }
        const a: number = gather(first);
        const b: number = gather(second);
        if (a < 0) return b;
        if (b < 0) return a;
        return node;
      };
      const found: number = gather(tree.root);
      root = found < 0 ? null : found;
    }
    const turns: number = windLoftSolid(tree, px, py, pz);
    if (root === null && turns <= 0) return null;
    if (root === null) {
      const { leaves: _leaves, reach: _reach, ...rest } = tree;
      return { ...rest, root: null, middle: { x: px, y: py, z: pz, turns } };
    }
    return {
      ...tree,
      root,
      leaves: Int32Array.from(kept),
      reach,
      middle: { x: px, y: py, z: pz, turns },
    };
  }
  // Two readings farther apart than the radius do not blend.
  const children: ILoftComposition[] = [];
  const { radius } = tree;
  for (const [order, child] of tree.children.entries()) {
    const kept: ILoftComposition | null = pruneLoftComposition(
      child,
      x,
      y,
      z,
      spread,
      limit + radius,
    );
    const full: boolean = kept?.type === "part" && kept.root === null;
    if (tree.type === "union") {
      if (kept && full) return kept;
    } else if (order === 0 ? !kept : full) return null;
    if (kept) children.push(kept);
  }
  if (children.length < 2) return children[0] ?? null;
  return { ...tree, children };
}
