import type { ILoftComposition } from "./ILoftComposition";
import { LOFT_ROOM } from "./LOFT_ROOM";
import { isSameLoftFrame } from "./isSameLoftFrame";
import { measureLoftRoom } from "./measureLoftRoom";
import { resolveLoftBlendDetail } from "./resolveLoftBlendDetail";
import { slopeLoftReading } from "./slopeLoftReading";

/**
 * Maximum dot product `(-nA) · nB` (or `nA · nB` for union) that can reach
 * opposing orientation (`cosine < 0`) across one cell with bounded curvature.
 */
const GAP_FACING_MARGIN: number = 0.25;

/**
 * Find the finest local detail ceiling requested by any blend or difference
 * node in `near` whose actual transition boundary intersects a cell of side
 * `side` and half-diagonal `halfDiag` evaluated at its center via `readAt`.
 *
 * Returns `finest` unchanged when no opted-in blend node (`node.detail !== undefined`)
 * is active in the cell, including when a difference reduces identically to a
 * single part over the entire cell (such as `(head union E) difference_r (C difference_0 E)`
 * over the interior of `E` inside `C`).
 */
export function findActiveBlendDetail(
  near: ILoftComposition,
  side: number,
  halfDiag: number,
  finest: number,
  steepest: number,
  readAt: (node: ILoftComposition, limit: number) => ILoftComposition.IReading | null,
): number {
  let best: number = finest;
  const cellMargin: number = steepest * halfDiag;

  const visit = (node: ILoftComposition): void => {
    if (node.type === "part") return;
    for (let i: number = 0; i < node.children.length; ++i) {
      visit(node.children[i]!);
    }
    if (node.detail === undefined) return;
    // Clamp against the cell's own participating `finest` detail (never an unrelated
    // distant part elsewhere in `node`, such as fine eyelids in a full-head tree).
    const target: number = resolveLoftBlendDetail(node.detail, finest);
    if (!(target < best) || !(side > target)) return;

    const room: number = 2 * LOFT_ROOM * target;
    const band: number = Math.max(node.radius, room);
    const readLimit: number = cellMargin + band;

    if (node.type === "difference") {
      const baseNode: ILoftComposition = node.children[0]!;
      if (
        node.children.length === 2 &&
        isStructurallyCoincidentCut(baseNode, node.children[1]!)
      ) {
        return;
      }
      // Evaluate cutters before `baseNode`: away from the cutter, `readAt(cutterNode)`
      // rejects on the cutter's AABB without ever evaluating `baseNode`. When the caller
      // passes a call-local cell-center solid cache into `readAt`, evaluating `baseNode`
      // explicitly is both bit-exact under `measureLoftGap` opposing walls and avoids
      // duplicate BVH searches for solids already evaluated at the cell center.
      let first: ILoftComposition.IReading | null = null;
      let firstSlope: readonly [number, number, number] | null = null;
      for (let i: number = 1; i < node.children.length; ++i) {
        const cutterNode: ILoftComposition = node.children[i]!;
        const cut: ILoftComposition.IReading | null = readAt(cutterNode, readLimit);
        if (cut === null) continue;
        if (cut.distance < -cellMargin || cut.distance > band + cellMargin) continue;
        if (first === null) {
          const baseReading: ILoftComposition.IReading | null = readAt(baseNode, readLimit);
          if (
            baseReading === null ||
            baseReading.distance < -(band + cellMargin) ||
            baseReading.distance > cellMargin
          ) {
            return;
          }
          first = baseReading;
        }
        // `cutLoftReading` negates `first`, so blend proximity is `|dA + dB|`
        // and gap proximity is `(-dA) + dB` when negated `first` faces `cut`.
        const inBlend: boolean =
          node.radius > 0 &&
          Math.abs(first.distance + cut.distance) <= node.radius + 2 * halfDiag;
        let inGap: boolean = false;
        if (!inBlend && -first.distance + cut.distance <= room + 2 * halfDiag) {
          firstSlope ??= slopeLoftReading(first);
          const cutSlope = slopeLoftReading(cut);
          const facingCosine: number = -(
            firstSlope[0] * cutSlope[0] +
            firstSlope[1] * cutSlope[1] +
            firstSlope[2] * cutSlope[2]
          );
          inGap = facingCosine < GAP_FACING_MARGIN;
        }
        if (!inBlend && !inGap) continue;
        if (
          isCellProvenCoincidentCut(
            baseNode,
            cutterNode,
            first,
            cut,
            halfDiag,
            band,
            readAt,
          )
        ) {
          continue;
        }
        best = target;
        return;
      }
      return;
    }

    // Union: active iff at least two distinct children meet within blend or gap reach.
    const readings: ILoftComposition.IReading[] = [];
    const slopes: (readonly [number, number, number] | null)[] = [];
    for (let i: number = 0; i < node.children.length; ++i) {
      const r: ILoftComposition.IReading | null = readAt(node.children[i]!, readLimit);
      if (r === null) continue;
      if (r.distance < -(band + cellMargin) || r.distance > band + cellMargin) continue;
      let rSlope: readonly [number, number, number] | null = null;
      for (let j: number = 0; j < readings.length; ++j) {
        const prev: ILoftComposition.IReading = readings[j]!;
        if (isSameSinglePartReading(prev, r)) continue;
        const inBlend: boolean =
          node.radius > 0 &&
          Math.abs(prev.distance - r.distance) <= node.radius + 2 * halfDiag;
        let inGap: boolean = false;
        if (!inBlend && prev.distance + r.distance <= room + 2 * halfDiag) {
          slopes[j] ??= slopeLoftReading(prev);
          rSlope ??= slopeLoftReading(r);
          const prevSlope = slopes[j]!;
          const facingCosine: number =
            prevSlope[0] * rSlope[0] +
            prevSlope[1] * rSlope[1] +
            prevSlope[2] * rSlope[2];
          inGap = facingCosine < GAP_FACING_MARGIN;
        }
        if (inBlend || inGap) {
          best = target;
          return;
        }
      }
      readings.push(r);
      slopes.push(rSlope);
    }
  };

  visit(near);
  return best;
}

function isSamePlacedPart(
  a: ILoftComposition.IPart,
  b: ILoftComposition.IPart,
): boolean {
  return a.solid === b.solid && isSameLoftFrame(a.frame, b.frame);
}

function isSameSinglePartReading(
  a: ILoftComposition.IReading,
  b: ILoftComposition.IReading,
): boolean {
  if (a.parts.length !== 1 || b.parts.length !== 1) return false;
  return (
    a.parts[0]!.weight === b.parts[0]!.weight &&
    isSamePlacedPart(a.parts[0]!.part, b.parts[0]!.part)
  );
}

/**
 * O(1) structural proof over the pruned neighborhood:
 * `base` is a single part `P` and `cutter` is `difference(_, full(root = null), P')`
 * with identical placed solid/frame, so `base - cutter === P` everywhere in the cell.
 */
function isStructurallyCoincidentCut(
  base: ILoftComposition,
  cutter: ILoftComposition,
): boolean {
  if (base.type !== "part" || base.root === null) return false;
  if (cutter.type !== "difference" || cutter.radius !== 0 || cutter.children.length !== 2) {
    return false;
  }
  const full: ILoftComposition = cutter.children[0]!;
  const guard: ILoftComposition = cutter.children[1]!;
  return isFullNode(full) && isGuardedByPartOnly(guard, base);
}

function isFullNode(node: ILoftComposition): boolean {
  if (node.type === "part") return node.root === null;
  if (node.type === "union") {
    for (let i: number = 0; i < node.children.length; ++i) {
      if (isFullNode(node.children[i]!)) return true;
    }
  }
  return false;
}

function isGuardedByPartOnly(
  node: ILoftComposition,
  part: ILoftComposition.IPart,
): boolean {
  if (node.type === "part") return isSamePlacedPart(node, part);
  return false;
}

function hasDeepInteriorNode(
  node: ILoftComposition,
  deepNeed: number,
): boolean {
  if (node.type === "part") {
    if (node.root === null) return true;
    const need: number = deepNeed + node.solid.rise;
    return (
      node.middle !== undefined &&
      node.middle.turns > 0 &&
      (node.middleClear ?? 0) > need
    );
  }
  if (node.type === "union") {
    for (let i: number = 0; i < node.children.length; ++i) {
      if (hasDeepInteriorNode(node.children[i]!, deepNeed)) return true;
    }
  }
  return false;
}

/**
 * Cell-ball proof that `base` reduces identically to single part `P` and `cutter`
 * reduces identically to `-P` over the entire cell ball of radius `cellReach`
 * with no other active contribution or gap from any sibling part.
 */
function isCellProvenCoincidentCut(
  baseNode: ILoftComposition,
  cutterNode: ILoftComposition,
  first: ILoftComposition.IReading,
  cut: ILoftComposition.IReading,
  halfDiag: number,
  band: number,
  readAt: (node: ILoftComposition, limit: number) => ILoftComposition.IReading | null,
): boolean {
  if (first.parts.length !== 1 || cut.parts.length !== 1) return false;
  if (first.parts[0]!.weight !== 1 || cut.parts[0]!.weight !== -1) return false;
  const partA: ILoftComposition.IPart = first.parts[0]!.part;
  const partB: ILoftComposition.IPart = cut.parts[0]!.part;
  if (!isSamePlacedPart(partA, partB)) return false;

  // Check cheap O(1) `cutterNode` structural & deep-interior conditions BEFORE walking `baseNode`.
  if (cutterNode.type !== "difference" || cutterNode.children.length !== 2) {
    return false;
  }
  const outerCutter: ILoftComposition = cutterNode.children[0]!;
  const innerGuard: ILoftComposition = cutterNode.children[1]!;
  const innerRoom: number = measureLoftRoom(cutterNode);
  const deepNeed: number =
    halfDiag + band + Math.max(cutterNode.radius, innerRoom);
  if (!hasDeepInteriorNode(outerCutter, deepNeed)) {
    return false;
  }
  // Prove `innerGuard` reduces solely to `partA` over the cell ball (supports both direct
  // `partA` and paired `union(0, earL, earR)` guards).
  if (
    !isOnlyPartInCell(innerGuard, partA, first.distance, halfDiag, readAt)
  ) {
    return false;
  }

  // Prove `baseNode` has no other contributing part across the cell ball.
  return isOnlyPartInCell(baseNode, partA, first.distance, halfDiag, readAt);
}

/**
 * Verify that every part in `node` other than `keep` stays strictly outside
 * blend/gap reach of `keep` over the cell ball of radius `halfDiag`.
 */
function isOnlyPartInCell(
  node: ILoftComposition,
  keep: ILoftComposition.IPart,
  keepDistance: number,
  halfDiag: number,
  readAt: (node: ILoftComposition, limit: number) => ILoftComposition.IReading | null,
): boolean {
  if (node.type === "part") {
    if (isSamePlacedPart(node, keep)) return true;
    if (node.root === null) return false;
    return readAt(node, Math.max(0, keepDistance) + 2 * halfDiag) === null;
  }
  const nodeRoom: number = measureLoftRoom(node);
  const childNeed: number = Math.max(
    Math.max(keepDistance, 0) + node.radius + 2 * halfDiag,
    nodeRoom - keepDistance + 2 * halfDiag,
  );
  if (node.type === "union") {
    for (let i: number = 0; i < node.children.length; ++i) {
      const child: ILoftComposition = node.children[i]!;
      if (child.type === "part") {
        if (isSamePlacedPart(child, keep)) continue;
        if (child.root === null) return false;
        if (readAt(child, childNeed) !== null) return false;
      } else if (!isOnlyPartInCell(child, keep, keepDistance, halfDiag, readAt)) {
        return false;
      }
    }
    return true;
  }
  if (!isOnlyPartInCell(node.children[0]!, keep, keepDistance, halfDiag, readAt)) {
    return false;
  }
  for (let i: number = 1; i < node.children.length; ++i) {
    if (readAt(node.children[i]!, childNeed) !== null) return false;
  }
  return true;
}
