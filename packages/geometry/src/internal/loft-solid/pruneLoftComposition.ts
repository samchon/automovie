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
 * triangles of a part shorten in the same way as the operations.
 *
 * @reference libfive 918387a, `include/libfive/render/brep/dc/dc_tree.inl:94-128`,
 *   `intervalAndPush`: every cell passes a shortened expression to its children. */
export function pruneLoftComposition(
  tree: ILoftComposition, x: number, y: number, z: number, spread: number, limit: number,
): ILoftComposition | null {
  if (tree.type === "part") {
    if (tree.root === null) return tree;
    const { solid } = tree;
    const [px, py, pz] = enterLoftFrame(tree.frame, x, y, z);
    const reach: number = spread + limit + solid.rise;
    /** Whether triangles under a node may lie in reach. */
    const touches = (node: number): boolean => {
      if (boundLoftSolid(solid, node, px, py, pz) >= reach * reach) return false;
      const second: number = solid.nodes[2 * node + 1]!;
      return second < 0 || touches(solid.nodes[2 * node]!) || touches(second);
    };
    let root: number | null = touches(tree.root) ? tree.root : null;
    while (root !== null && solid.nodes[2 * root + 1]! > 0) {
      const [first, second]: [number, number] = [
        solid.nodes[2 * root]!,
        solid.nodes[2 * root + 1]!,
      ];
      const one: boolean = touches(first);
      if (one && touches(second)) break;
      root = one ? first : second;
    }
    const turns: number = windLoftSolid(tree, px, py, pz);
    return root !== null || turns > 0
      ? { ...tree, root, middle: { x: px, y: py, z: pz, turns } }
      : null;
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
