import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftWindingEvidence } from "./ILoftWindingEvidence";
import { containsLoftReach } from "./containsLoftReach";
import { loftBoxInReach } from "./loftBoxInReach";
import { measureLoftRoom } from "./measureLoftRoom";
import { needsLoftLength } from "./needsLoftLength";
import { windLoftSolid } from "./windLoftSolid";

/**
 * Maximum number of overlapping BVH leaves materialized as a flat leaf list.
 * Upper and mid-level octree cells touching more leaves store only the compact
 * lowest-common-ancestor `root` index and use O(log N) BVH traversal.
 */
const LEAF_LIST_CAP: number = 16;

// Module-level non-re-entrant scratch for flat leaf gathering in `pruneLoftComposition`
// (never read across calls; eliminates 3 per-call JS array allocations and closure capture).
const PRUNE_GATHER_STACK: Int32Array = new Int32Array(8 * LEAF_LIST_CAP);
const PRUNE_GATHER_PROVEN: Uint8Array = new Uint8Array(8 * LEAF_LIST_CAP);
const PRUNE_GATHER_KEPT: Int32Array = new Int32Array(LEAF_LIST_CAP);

function nodeInReach(
  bounds: Float64Array,
  node: number,
  px: number,
  py: number,
  pz: number,
  reach: number,
  reach2: number,
  loReach2: number,
  hiReach2: number,
): boolean {
  const k: number = 6 * node;
  const lx: number = bounds[k]!;
  const hx: number = bounds[k + 3]!;
  const dx: number = px < lx ? lx - px : px > hx ? px - hx : 0;
  const ly: number = bounds[k + 1]!;
  const hy: number = bounds[k + 4]!;
  const dy: number = py < ly ? ly - py : py > hy ? py - hy : 0;
  const lz: number = bounds[k + 2]!;
  const hz: number = bounds[k + 5]!;
  const dz: number = pz < lz ? lz - pz : pz > hz ? pz - hz : 0;
  const d2: number = dx * dx + dy * dy + dz * dz;
  if (d2 < loReach2) return true;
  if (d2 > hiReach2) return false;
  return loftBoxInReach(bounds, node, px, py, pz, reach, reach2, d2);
}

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
    let px: number = x;
    let py: number = y;
    let pz: number = z;
    const frame = tree.frame;
    if (frame !== null) {
      const { axes: [p, q, r], origin } = frame;
      const a: number = x - origin[0];
      const b: number = y - origin[1];
      const c: number = z - origin[2];
      px = p[0] * a + p[1] * b + p[2] * c;
      py = q[0] * a + q[1] * b + q[2] * c;
      pz = r[0] * a + r[1] * b + r[2] * c;
    }
    const reach: number = spread + limit + solid.rise;
    const reach2: number = reach * reach;
    // Leave boxes with indistinguishable squares for the search by length.
    if (needsLoftLength(solid.bounds, px, py, pz, reach, reach2)) return tree;
    const reachErr: number =
      reach2 === Infinity || reach2 === 0
        ? 0
        : 8 * Number.EPSILON * reach2 + 8 * Number.MIN_VALUE;
    const loReach2: number = reach2 === Infinity ? Infinity : reach2 - reachErr;
    const hiReach2: number = reach2 === Infinity ? Infinity : reach2 + reachErr;
    const bounds: Float64Array = solid.bounds;
    let canFilterLeaves: boolean = false;
    if (
      tree.leaves !== undefined &&
      tree.middle !== undefined &&
      tree.reach !== undefined &&
      tree.reach >= reach
    ) {
      canFilterLeaves =
        containsLoftReach(tree.middle, px, py, pz, tree.reach - reach);
    }
    let root: number | null = null;
    let leaves: Int32Array | undefined;
    if (canFilterLeaves) {
      const parentLeaves: Int32Array = tree.leaves!;
      let keptCount: number = 0;
      for (let i: number = 0; i < parentLeaves.length; ++i) {
        const leaf: number = parentLeaves[i]!;
        if (nodeInReach(bounds, leaf, px, py, pz, reach, reach2, loReach2, hiReach2)) {
          PRUNE_GATHER_KEPT[keptCount++] = leaf;
        }
      }
      if (keptCount > 0) {
        root = keptCount === 1 ? PRUNE_GATHER_KEPT[0]! : tree.root;
        leaves =
          keptCount === parentLeaves.length
            ? parentLeaves
            : PRUNE_GATHER_KEPT.slice(0, keptCount);
      }
    } else {
      const { nodes } = solid;
      // O(depth) descent to the lowest common ancestor overlapping `reach2`.
      // Check root once up front; each surviving child is already proven in reach.
      let node: number = tree.root;
      let forkFirst: number = -1;
      let forkSecond: number = -1;
      if (nodeInReach(bounds, node, px, py, pz, reach, reach2, loReach2, hiReach2)) {
        for (;;) {
          const first: number = nodes[2 * node]!;
          const second: number = nodes[2 * node + 1]!;
          if (second < 0) {
            root = node;
            break;
          }
          const hitFirst: boolean = nodeInReach(
            bounds, first, px, py, pz, reach, reach2, loReach2, hiReach2,
          );
          const hitSecond: boolean = nodeInReach(
            bounds, second, px, py, pz, reach, reach2, loReach2, hiReach2,
          );
          if (hitFirst && hitSecond) {
            root = node;
            forkFirst = first;
            forkSecond = second;
            break;
          }
          if (hitFirst) node = first;
          else if (hitSecond) node = second;
          else break;
        }
      }
      if (root !== null) {
        if (forkSecond < 0) {
          leaves =
            tree.leaves !== undefined &&
            tree.leaves.length === 1 &&
            tree.leaves[0] === root
              ? tree.leaves
              : Int32Array.of(root);
        } else {
          // Bounded leaf gather: abort immediately if > LEAF_LIST_CAP leaves
          // overlap, avoiding large allocations and linear scans on upper cells.
          // `root` was expanded above (1 step) and both direct children are already proven in reach.
          PRUNE_GATHER_STACK[0] = forkSecond;
          PRUNE_GATHER_PROVEN[0] = 1;
          PRUNE_GATHER_STACK[1] = forkFirst;
          PRUNE_GATHER_PROVEN[1] = 1;
          let stackTop: number = 2;
          let keptCount: number = 0;
          let overflow: boolean = false;
          let steps: number = 1;
          const maxSteps: number = 4 * LEAF_LIST_CAP;
          while (stackTop > 0) {
            if (++steps > maxSteps) {
              overflow = true;
              break;
            }
            const cur: number = PRUNE_GATHER_STACK[--stackTop]!;
            const proven: number = PRUNE_GATHER_PROVEN[stackTop]!;
            if (
              proven === 0 &&
              !nodeInReach(bounds, cur, px, py, pz, reach, reach2, loReach2, hiReach2)
            )
              continue;
            const first: number = nodes[2 * cur]!;
            const second: number = nodes[2 * cur + 1]!;
            if (second < 0) {
              if (keptCount === LEAF_LIST_CAP) {
                overflow = true;
                break;
              }
              PRUNE_GATHER_KEPT[keptCount++] = cur;
            } else {
              // Visit `first` before `second` in canonical ascending leaf/triangle order.
              PRUNE_GATHER_STACK[stackTop] = second;
              PRUNE_GATHER_PROVEN[stackTop++] = 0;
              PRUNE_GATHER_STACK[stackTop] = first;
              PRUNE_GATHER_PROVEN[stackTop++] = 0;
            }
          }
          if (!overflow) {
            if (keptCount === 0) {
              root = null;
            } else {
              if (keptCount === 1) root = PRUNE_GATHER_KEPT[0]!;
              leaves = PRUNE_GATHER_KEPT.slice(0, keptCount);
            }
          }
        }
      }
    }
    const evidence: ILoftWindingEvidence | undefined = windingEvidence?.get(
      tree,
    );
    const evidenceMatch: boolean =
      evidence !== undefined &&
      evidence.x === px &&
      evidence.y === py &&
      evidence.z === pz &&
      evidence.solid === tree.solid &&
      evidence.root === tree.root &&
      evidence.middle === tree.middle &&
      evidence.leaves === tree.leaves &&
      evidence.reach === tree.reach;
    const turns: number = evidenceMatch
      ? evidence!.turns
      : windLoftSolid(tree, px, py, pz);
    const hint: number | undefined =
      evidenceMatch && evidence!.nearest >= 0 ? evidence!.nearest : tree.hint;
    if (root === null && turns <= 0) return null;
    // Every search reads these fields, so all pruned parts state them in one order.
    return {
      type: "part",
      name: tree.name,
      solid,
      frame,
      holds: tree.holds,
      folds: tree.folds,
      root,
      leaves,
      reach: leaves === undefined ? undefined : reach,
      hint: root === null ? undefined : hint,
      middleClear: evidenceMatch && evidence!.clear > 0 ? evidence!.clear : undefined,
      middle: { x: px, y: py, z: pz, turns },
    };
  }
  const children: ILoftComposition[] = [];
  const reach: number = Math.max(limit + tree.radius, measureLoftRoom(tree));
  for (let order: number = 0; order < tree.children.length; ++order) {
    const kept: ILoftComposition | null = pruneLoftComposition(
      tree.children[order]!,
      x,
      y,
      z,
      spread,
      reach,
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
