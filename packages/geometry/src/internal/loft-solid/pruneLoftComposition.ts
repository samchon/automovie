import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { boundLoftSolid } from "./boundLoftSolid";
import { enterLoftFrame } from "./enterLoftFrame";
import { windLoftSolid } from "./windLoftSolid";

/**
 * Maximum number of overlapping BVH leaves materialized as a flat leaf list.
 * Upper and mid-level octree cells touching more leaves store only the compact
 * lowest-common-ancestor `root` index and use O(log N) BVH traversal.
 */
const LEAF_LIST_CAP: number = 16;

/**
 * Leave out of a composition what cannot shape it at one place. Null means that
 * the place is outside.
 *
 * Within the spread around the point, the pruned composition reads the same as
 * the whole one wherever that lies within the limit. Elsewhere both lie beyond
 * the limit on the same side.
 *
 * Each cell of an octree then works with its own shortened composition. The
 * triangles of a part shorten in the same way as the operations; small leaf
 * sets (`<= LEAF_LIST_CAP`) materialize a compact flat leaf list while larger
 * subtrees keep only their compact LCA root.
 */
export function pruneLoftComposition(
  tree: ILoftComposition,
  x: number,
  y: number,
  z: number,
  spread: number,
  limit: number,
  windingEvidence?: ReadonlyMap<ILoftComposition.IPart, ILoftWindingEvidence>,
): ILoftComposition | null {
  if (tree.type === "part") {
    if (tree.root === null) return tree;
    const { solid } = tree;
    const [px, py, pz] = enterLoftFrame(tree.frame, x, y, z);
    const reach: number = spread + limit + solid.rise;
    const reach2: number = reach * reach;
    let canFilterLeaves: boolean = false;
    if (
      tree.leaves !== undefined &&
      tree.middle !== undefined &&
      tree.reach !== undefined &&
      tree.reach >= reach
    ) {
      const mx: number = px - tree.middle.x;
      const my: number = py - tree.middle.y;
      const mz: number = pz - tree.middle.z;
      const margin: number = tree.reach - reach;
      canFilterLeaves = mx * mx + my * my + mz * mz <= margin * margin;
    }
    let root: number | null = null;
    let leaves: Int32Array | undefined;
    if (canFilterLeaves) {
      const parentLeaves: Int32Array = tree.leaves!;
      const kept: number[] = [];
      for (let i: number = 0; i < parentLeaves.length; ++i) {
        const leaf: number = parentLeaves[i]!;
        if (boundLoftSolid(solid, leaf, px, py, pz) < reach2) kept.push(leaf);
      }
      if (kept.length > 0) {
        root = kept.length === 1 ? kept[0]! : tree.root;
        leaves = Int32Array.from(kept);
      }
    } else {
      const { nodes } = solid;
      // O(depth) descent to the lowest common ancestor overlapping `reach2`.
      let node: number = tree.root;
      for (;;) {
        if (boundLoftSolid(solid, node, px, py, pz) >= reach2) break;
        const first: number = nodes[2 * node]!;
        const second: number = nodes[2 * node + 1]!;
        if (second < 0) {
          root = node;
          break;
        }
        const hitFirst: boolean = boundLoftSolid(solid, first, px, py, pz) < reach2;
        const hitSecond: boolean = boundLoftSolid(solid, second, px, py, pz) < reach2;
        if (hitFirst && hitSecond) {
          root = node;
          break;
        }
        if (hitFirst) node = first;
        else if (hitSecond) node = second;
        else break;
      }
      if (root !== null) {
        if (nodes[2 * root + 1]! < 0) {
          leaves = Int32Array.of(root);
        } else {
          // Bounded leaf gather: abort immediately if > LEAF_LIST_CAP leaves
          // overlap, avoiding large allocations and linear scans on upper cells.
          const stack: number[] = [root];
          const kept: number[] = [];
          let overflow: boolean = false;
          let steps: number = 0;
          const maxSteps: number = 4 * LEAF_LIST_CAP;
          while (stack.length > 0) {
            if (++steps > maxSteps) {
              overflow = true;
              break;
            }
            const cur: number = stack.pop()!;
            if (boundLoftSolid(solid, cur, px, py, pz) >= reach2) continue;
            const first: number = nodes[2 * cur]!;
            const second: number = nodes[2 * cur + 1]!;
            if (second < 0) {
              if (kept.length === LEAF_LIST_CAP) {
                overflow = true;
                break;
              }
              kept.push(cur);
            } else {
              // Visit `first` before `second` in canonical ascending leaf/triangle order.
              stack.push(second, first);
            }
          }
          if (!overflow) {
            if (kept.length === 0) {
              root = null;
            } else {
              if (kept.length === 1) root = kept[0]!;
              leaves = Int32Array.from(kept);
            }
          }
        }
      }
    }
    const evidence: ILoftWindingEvidence | undefined = windingEvidence?.get(tree);
    const turns: number =
      evidence !== undefined &&
      evidence.x === px &&
      evidence.y === py &&
      evidence.z === pz &&
      evidence.solid === tree.solid &&
      evidence.root === tree.root &&
      evidence.middle === tree.middle &&
      evidence.leaves === tree.leaves &&
      evidence.reach === tree.reach
        ? evidence.turns
        : windLoftSolid(tree, px, py, pz);
    if (root === null && turns <= 0) return null;
    if (root === null) {
      const { leaves: _leaves, reach: _reach, ...rest } = tree;
      return { ...rest, root: null, middle: { x: px, y: py, z: pz, turns } };
    }
    if (leaves !== undefined) {
      return {
        ...tree,
        root,
        leaves,
        reach,
        middle: { x: px, y: py, z: pz, turns },
      };
    }
    const { leaves: _leaves, reach: _reach, ...rest } = tree;
    return {
      ...rest,
      root,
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
      windingEvidence,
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
