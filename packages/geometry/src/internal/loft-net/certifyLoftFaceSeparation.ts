import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import type { ILoftSolidReading } from "../loft-solid/ILoftSolidReading";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import { enterLoftFrame } from "../loft-solid/enterLoftFrame";
import { readLoftComposition } from "../loft-solid/readLoftComposition";
import { readLoftSolid } from "../loft-solid/readLoftSolid";
import type { ILoftPairContext } from "./ILoftPairContext";
import { lowerBoundLoftUnionTree } from "./lowerBoundLoftUnionTree";

type Vector = readonly [number, number, number];

interface ISubTriangle {
  readonly a: Vector;
  readonly b: Vector;
  readonly c: Vector;
  readonly lowerOther: number;
  readonly depth: number;
}

const MAX_DEPTH: number = 10;
const MAX_SUBTRIANGLES: number = 512;
const DISTANCE_EPS: number = 1e-12;
const RISE_ROUNDING: number = 2e-15;
/**
 * Exact global maximum pull ratio for `union(R, peer, first, second)` with
 * `d_peer >= d_first` over all `p_1 in [0, 1/6]` and all `s_1 >= s_2` where
 * `|w_first| == |w_second|`: `(1/6 + 1 - sqrt(2/3)) / 2 + (2/3)^(3/2) / 6`.
 */
const SINGLE_LCA_PEER_MAX_PULL: number =
  (1 / 6 + 1 - Math.sqrt(2 / 3)) / 2 + powBinary64(2 / 3, 1.5) / 6;

/**
 * Certify that a carried face of `partOne` cannot introduce an added join with
 * `partOther` in the target composition.
 *
 * Returns `true` only when every sub-triangle of the face is mathematically
 * proven separated by one of:
 * 1. Exact no-interaction bound (`apart >= width` and `sum >= pairGap`),
 * 2. Exact ancestor screening (`other` eliminated with zero weight below LCA),
 * 3. Certified bisector separation for previously-near uncrossed pure-union
 *    pairs using exact tree-recursive pull, algebraic weight dominance and
 *    the segment-exit closest-point sum bound, or
 * 4. Strict dominance by an already-joined union corner owner `C` on a mixed face.
 *
 * Any contact, negative winding, uncertified band or exhausted subdivision
 * budget fails closed (`false`).
 */
export function certifyLoftFaceSeparation(
  tree: ILoftComposition,
  context: ILoftPairContext,
  partOne: ILoftComposition.IPart,
  partOther: ILoftComposition.IPart,
  corners: readonly [Vector, Vector, Vector],
  faceLocalAt: Vector,
  faceDistance: number,
  allowNoBridge: boolean,
  allowDominators: boolean,
): boolean {
  const riseOther: number = partOther.solid.rise;
  if (faceDistance <= riseOther) return false;

  // Step 0: confirm `faceLocalAt` lies strictly outside `partOther`.
  // Because `corners` is connected and `faceDistance > 0`, the entire face then
  // lies strictly outside `partOther` with `d_other(p) >= faceDistance - riseOther`.
  const atOther: ILoftSolidReading | null = readLoftSolid(
    partOther,
    faceLocalAt[0],
    faceLocalAt[1],
    faceLocalAt[2],
    Infinity,
  );
  if (!atOther || atOther.distance <= 0 || atOther.distance === Infinity)
    return false;

  const {
    lcaType,
    pureUnionPath,
    width,
    minCell,
    pairGap,
    otherAncestors,
    joinedDominators,
  } = context;
  const canRule3: boolean =
    allowNoBridge &&
    pureUnionPath &&
    partOne.holds === undefined &&
    partOther.holds === undefined;

  const stack: ISubTriangle[] = [{
    a: corners[0],
    b: corners[1],
    c: corners[2],
    lowerOther: faceDistance - riseOther,
    depth: 0,
  }];
  let evaluated: number = 0;

  while (stack.length > 0) {
    if (++evaluated > MAX_SUBTRIANGLES) return false;
    const tri: ISubTriangle = stack.pop()!;
    const { a, b, c, depth } = tri;
    const cx: number = (a[0] + b[0] + c[0]) / 3;
    const cy: number = (a[1] + b[1] + c[1]) / 3;
    const cz: number = (a[2] + b[2] + c[2]) / 3;
    const r: number = Math.max(
      distance3(cx, cy, cz, a),
      distance3(cx, cy, cz, b),
      distance3(cx, cy, cz, c),
    );
    const rPad: number = r * (1 + DISTANCE_EPS) + DISTANCE_EPS;

    // Evaluate `partOne` at centroid `c` with exact mesh-signed-distance enclosure.
    const oneBounds = enclosePartAt(partOne, cx, cy, cz, rPad);
    if (!oneBounds) return false;
    const { lower: lowerOne, upper: upperOne } = oneBounds;
    // Clamp to include 0 so an unseated/displaced face cannot falsely pass as far from `partOne`.
    const lowerSurf: number = lowerOne < 0 ? lowerOne : 0;
    const upperSurf: number = upperOne > 0 ? upperOne : 0;

    // At depth 0, try the zero-extra-read lower bound from `reachLoftFace` first.
    let lowerOther: number = tri.lowerOther;
    if (checkNoInteraction(lcaType, width, pairGap, lowerOther, lowerSurf, upperSurf))
      continue;

    // Read `partOther` at centroid `c` for tighter sub-triangle bounds and contact check.
    const otherBounds = enclosePartAt(partOther, cx, cy, cz, rPad);
    if (!otherBounds || otherBounds.distance <= 0) return false;
    if (otherBounds.lower > lowerOther) lowerOther = otherBounds.lower;

    if (lowerOther > 0) {
      // Rule 1: exact pairwise no-interaction bound.
      if (checkNoInteraction(lcaType, width, pairGap, lowerOther, lowerSurf, upperSurf))
        continue;

      // On a union fillet or mixed face seated on `tree`'s zero-isosurface, `d_one`
      // is legitimately positive (`lowerOne > 0`) while `d_tree ≈ 0`; use the true
      // `lowerOne` once `c` is verified seated on `tree` (not dragged into empty space).
      if (
        lcaType === "union" &&
        lowerOne > 0 &&
        lowerOther - upperOne >= width &&
        lowerOther + lowerOne >= pairGap &&
        isSeatedUnionPoint(tree, cx, cy, cz, minCell, width, rPad, lowerOther)
      )
        continue;

      // Rule 2: exact ancestor screening strictly below LCA.
      if (isScreenedByAncestor(otherAncestors, partOther.solid.detail, cx, cy, cz, rPad, lowerOther))
        continue;

      // Rule 3: certified bisector separation for previously-near uncrossed pure-union pairs.
      // When seated on a union fillet (`lowerOne > 0`), the segment-exit closest-point
      // theorem gives `s_1 + s_2 >= lowerOther + lowerOne` and `||m - p*|| = s_1 - d_one(p*)`.
      // Unseated or slightly inside faces fall back conservatively to `lowerOther - filletPad`.
      if (canRule3 && lowerOther > upperOne) {
        const seatedFillet: boolean =
          lowerOne > 0 &&
          isSeatedUnionPoint(tree, cx, cy, cz, minCell, width, rPad, lowerOther);
        const filletPad: number = Math.max(-lowerSurf, upperSurf);
        const dSep: number = seatedFillet
          ? lowerOther + lowerOne
          : lowerOther - filletPad;
        const centerOffset: number = seatedFillet ? rPad : rPad + filletPad;
        const seatedLowerOne: number = seatedFillet ? lowerOne : 0;
        if (
          dSep >= pairGap &&
          dSep > width / 3 &&
          isBisectorClearOfPeers(
            tree,
            context,
            cx,
            cy,
            cz,
            centerOffset,
            seatedLowerOne,
            dSep,
          )
        )
          continue;
      }

      // Rule 4: an already-joined union peer strictly dominates both `one` and
      // `other` on this sub-triangle while `pair(one, other)` stays strictly outside.
      if (
        allowDominators &&
        joinedDominators.length > 0 &&
        lcaType === "union" &&
        lowerOne > 0 &&
        lowerOne + lowerOther >= pairGap
      ) {
        const minApart: number = lowerOther > upperOne
          ? lowerOther - upperOne
          : lowerOne > otherBounds.upper
            ? lowerOne - otherBounds.upper
            : 0;
        const hMax: number = width > 0 && minApart < width ? 1 - minApart / width : 0;
        const pairLower: number = Math.min(lowerOne, lowerOther) - (hMax * hMax * hMax * width) / 6;
        if (pairLower > 0 && isDominatedByPeer(joinedDominators, cx, cy, cz, rPad, pairLower))
          continue;
      }
    }

    // Exact point-witness early rejection: `c` lies inside `tri`, so if none of
    // Rules 1-4 can hold even at `c` itself (r = 0), no subdivision can certify `tri`.
    if (
      !canPointPassAnyRule(
        lcaType,
        width,
        pairGap,
        otherAncestors,
        joinedDominators,
        partOther.solid.detail,
        oneBounds.distance,
        otherBounds.distance,
        cx,
        cy,
        cz,
        canRule3,
        allowDominators,
      )
    )
      return false;

    if (depth >= MAX_DEPTH) return false;
    // Bisect along the longest edge so only the narrow unresolved strip refines.
    const ab2: number = distanceSquared3(a, b);
    const bc2: number = distanceSquared3(b, c);
    const ca2: number = distanceSquared3(c, a);
    const nextDepth: number = depth + 1;
    if (ab2 >= bc2 && ab2 >= ca2) {
      const m: Vector = midpoint(a, b);
      stack.push(
        { a, b: m, c, lowerOther, depth: nextDepth },
        { a: m, b, c, lowerOther, depth: nextDepth },
      );
    } else if (bc2 >= ca2) {
      const m: Vector = midpoint(b, c);
      stack.push(
        { a, b, c: m, lowerOther, depth: nextDepth },
        { a, b: m, c, lowerOther, depth: nextDepth },
      );
    } else {
      const m: Vector = midpoint(c, a);
      stack.push(
        { a, b, c: m, lowerOther, depth: nextDepth },
        { a: m, b, c, lowerOther, depth: nextDepth },
      );
    }
  }

  return true;
}

function isSeatedUnionPoint(
  tree: ILoftComposition,
  cx: number,
  cy: number,
  cz: number,
  minCell: number,
  width: number,
  rPad: number,
  lowerOther: number,
): boolean {
  const seatLimit: number = 0.5 * minCell + rPad;
  const treeReading = readLoftComposition(tree, cx, cy, cz, seatLimit + width);
  return (
    treeReading !== null &&
    Math.abs(treeReading.distance) <= seatLimit &&
    lowerOther > Math.abs(treeReading.distance) + rPad
  );
}

function checkNoInteraction(
  lcaType: "union" | "difference",
  width: number,
  pairGap: number,
  lowerOther: number,
  lowerSurf: number,
  upperSurf: number,
): boolean {
  if (lcaType === "union")
    return lowerOther - upperSurf >= width && lowerOther + lowerSurf >= pairGap;
  return (
    lowerOther + lowerSurf >= width &&
    lowerOther - upperSurf >= pairGap &&
    lowerOther + lowerSurf >= pairGap
  );
}

function isScreenedByAncestor(
  ancestors: readonly ILoftPairContext.IAncestorScreen[],
  otherDetail: number,
  cx: number,
  cy: number,
  cz: number,
  rPad: number,
  lowerOther: number,
): boolean {
  for (let i: number = 0; i < ancestors.length; ++i) {
    const { radius, screeners } = ancestors[i]!;
    for (let j: number = 0; j < screeners.length; ++j) {
      const { part: screen } = screeners[j]!;
      const bounds = enclosePartAt(screen, cx, cy, cz, rPad);
      if (!bounds) continue;
      const screenGap: number = 2 * LOFT_ROOM * Math.min(screen.solid.detail, otherDetail);
      if (lowerOther - bounds.upper >= radius && lowerOther + bounds.lower >= screenGap)
        return true;
    }
  }
  return false;
}

function isDominatedByPeer(
  dominators: readonly ILoftPairContext.IPeerPart[],
  cx: number,
  cy: number,
  cz: number,
  rPad: number,
  pairLower: number,
): boolean {
  for (let i: number = 0; i < dominators.length; ++i) {
    const { part, box } = dominators[i]!;
    if (pointBoxDistance(box, cx, cy, cz) - rPad - part.solid.rise >= pairLower)
      continue;
    const bounds = enclosePartAt(part, cx, cy, cz, rPad);
    if (bounds && bounds.upper < pairLower) return true;
  }
  return false;
}

/**
 * Pointwise necessary condition at centroid `c` (`r = 0`). Every rule uses
 * interval bounds that contain the exact point values at `c`, so failing all
 * four rules at `c` proves no subdivision of `tri` can ever certify `tri`.
 */
function canPointPassAnyRule(
  lcaType: "union" | "difference",
  width: number,
  pairGap: number,
  ancestors: readonly ILoftPairContext.IAncestorScreen[],
  dominators: readonly ILoftPairContext.IPeerPart[],
  otherDetail: number,
  dOne: number,
  dOther: number,
  cx: number,
  cy: number,
  cz: number,
  allowNoBridge: boolean,
  allowDominators: boolean,
): boolean {
  if (dOther <= 0) return false;
  const lowSurf: number = dOne < 0 ? dOne : 0;
  const highSurf: number = dOne > 0 ? dOne : 0;
  if (checkNoInteraction(lcaType, width, pairGap, dOther, lowSurf, highSurf))
    return true;
  if (lcaType === "union" && dOne > 0 && dOther - dOne >= width && dOther + dOne >= pairGap)
    return true;
  for (let i: number = 0; i < ancestors.length; ++i) {
    const { radius, screeners } = ancestors[i]!;
    for (let j: number = 0; j < screeners.length; ++j) {
      const { part: screen } = screeners[j]!;
      const local = enterLoftFrame(screen.frame, cx, cy, cz);
      const r = readLoftSolid(screen, local[0], local[1], local[2], Infinity);
      if (!r || r.distance === -Infinity || r.distance === Infinity) continue;
      const screenGap: number = 2 * LOFT_ROOM * Math.min(screen.solid.detail, otherDetail);
      if (dOther - r.distance >= radius && dOther + r.distance >= screenGap)
        return true;
    }
  }
  if (allowNoBridge && dOther > dOne) {
    const dSep: number = dOther + dOne;
    if (dSep >= pairGap && dSep > width / 3) return true;
  }
  if (allowDominators && dominators.length > 0 && lcaType === "union" && dOne > 0 && dOne + dOther >= pairGap) {
    const apart: number = Math.abs(dOther - dOne);
    const h: number = width > 0 && apart < width ? 1 - apart / width : 0;
    const pairLower: number = Math.min(dOne, dOther) - (h * h * h * width) / 6;
    if (pairLower > 0) {
      for (let i: number = 0; i < dominators.length; ++i) {
        const { part, box } = dominators[i]!;
        if (pointBoxDistance(box, cx, cy, cz) - part.solid.rise >= pairLower)
          continue;
        const local = enterLoftFrame(part.frame, cx, cy, cz);
        const r = readLoftSolid(part, local[0], local[1], local[2], Infinity);
        if (r && r.distance > -Infinity && r.distance < pairLower)
          return true;
      }
    }
  }
  return false;
}

function isBisectorClearOfPeers(
  tree: ILoftComposition,
  context: ILoftPairContext,
  cx: number,
  cy: number,
  cz: number,
  centerOffset: number,
  seatedLowerOne: number,
  dSep: number,
): boolean {
  const {
    width,
    onePart,
    otherPart,
    lca,
    oneChildAtLca,
    otherChildAtLca,
    peerLeaves,
    maxUnionPull,
  } = context;
  const halfSep: number = dSep / 2;
  if (halfSep <= width / 6) return false;
  if (peerLeaves.length === 0) return true;

  const maxTargetDetail: number = Math.max(
    onePart.solid.detail,
    otherPart.solid.detail,
  );
  const signedCache: Map<ILoftComposition.IPart, number | null> = new Map();
  const readSigned = (
    peer: ILoftPairContext.IPeerLeaf,
    needed: number,
  ): number | null => {
    const cached: number | null | undefined = signedCache.get(peer.part);
    if (cached !== undefined) return cached;
    const boxDist: number = pointBoxDistance(peer.box, cx, cy, cz);
    const rise: number = peer.part.solid.rise;
    if (boxDist - rise >= needed) return boxDist;
    const local = enterLoftFrame(peer.part.frame, cx, cy, cz);
    const reading = readLoftSolid(
      peer.part,
      local[0],
      local[1],
      local[2],
      Infinity,
    );
    const signed: number | null =
      reading && reading.distance > -Infinity && reading.distance < Infinity
        ? reading.distance + riseOfReading(peer.part.solid, reading)
        : null;
    signedCache.set(peer.part, signed);
    return signed;
  };

  let sMinMax: number = maxUnionPull;
  let asymMax: number = width / 2;
  const leafBounds: number[] = new Array<number>(peerLeaves.length);
  const effectiveMap: Map<ILoftComposition.IPart, number> = new Map();

  for (let iter: number = 0; iter <= peerLeaves.length + 2; ++iter) {
    const ballR: number = centerOffset + Math.max(0, sMinMax - seatedLowerOne);
    const sUpper: number = sMinMax + 2 * asymMax;
    const activePeers: ILoftPairContext.IPeerLeaf[] = [];
    const activeIndices: number[] = [];

    for (let i: number = 0; i < peerLeaves.length; ++i) {
      const peer: ILoftPairContext.IPeerLeaf = peerLeaves[i]!;
      const gapNeed: number =
        2 * LOFT_ROOM * Math.min(peer.part.solid.detail, maxTargetDetail);
      const neededLower: number = Math.max(
        sUpper + peer.maxJoinRadius,
        gapNeed - halfSep,
      );
      const signed: number | null = readSigned(peer, ballR + neededLower);
      if (signed === null) return false;
      const rise: number = peer.part.solid.rise;
      const minAtBisector: number =
        signed - ballR - rise - RISE_ROUNDING * (Math.abs(signed) + rise);
      leafBounds[i] = minAtBisector;
      if (minAtBisector < neededLower) {
        if (peer.inDifference) return false;
        activePeers.push(peer);
        activeIndices.push(i);
      }
    }

    if (activePeers.length === 0) return true;

    effectiveMap.clear();
    effectiveMap.set(onePart, halfSep);
    effectiveMap.set(otherPart, halfSep);
    const activeSet: Set<ILoftComposition.IPart> = new Set([onePart, otherPart]);
    const prefixFloor: Map<
      ILoftComposition.IBlend,
      { readonly beforeChild: number; readonly floor: number }
    > = new Map();

    // Never assume `d_q >= halfSep` for a peer leaf unless proved by algebraic
    // weight dominance inside `domNode`. When contenders exist with `L_r >= halfSep`,
    // `certifiedDominatorLower` gives the exact fractional-weight floor `halfSep - deltaDom`
    // on `acc` right before `domTarget` enters, avoiding double-counting contender pull.
    for (let k: number = 0; k < activePeers.length; ++k) {
      const peer: ILoftPairContext.IPeerLeaf = activePeers[k]!;
      const idx: number = activeIndices[k]!;
      const rawLower: number = leafBounds[idx]!;
      activeSet.add(peer.part);
      if (rawLower >= halfSep) {
        effectiveMap.set(peer.part, rawLower);
        continue;
      }
      const certified: number | null =
        peer.dominatorNode !== null && peer.dominatorTarget !== null
          ? certifiedDominatorLower(
              peer,
              lca,
              rawLower,
              peerLeaves,
              leafBounds,
              sMinMax,
              halfSep,
            )
          : null;
      if (certified !== null) {
        effectiveMap.set(peer.part, certified);
        const domNode: ILoftComposition.IBlend = peer.dominatorNode!;
        const targetChild: number = peer.dominatorTargetChildIndex;
        if (peer.dominatorChildIndex < targetChild) {
          const prev = prefixFloor.get(domNode);
          if (!prev || certified > prev.floor)
            prefixFloor.set(domNode, { beforeChild: targetChild, floor: certified });
        }
      } else {
        effectiveMap.set(peer.part, rawLower);
      }
    }

    // Verify pairwise gap-fill freedom across all active leaves.
    const activeList: ILoftComposition.IPart[] = Array.from(activeSet);
    for (let a: number = 0; a < activeList.length; ++a) {
      const pa: ILoftComposition.IPart = activeList[a]!;
      const la: number = effectiveMap.get(pa)!;
      for (let b: number = a + 1; b < activeList.length; ++b) {
        const pb: ILoftComposition.IPart = activeList[b]!;
        const lb: number = effectiveMap.get(pb)!;
        const pairGapAB: number =
          2 * LOFT_ROOM * Math.min(pa.solid.detail, pb.solid.detail);
        if (la + lb < pairGapAB) return false;
      }
    }

    const lowerAtHalf: number = lowerBoundLoftUnionTree(
      tree,
      (leaf) => effectiveMap.get(leaf) ?? Infinity,
      true,
      prefixFloor,
    );
    const treePullAtHalf: number =
      lowerAtHalf === -Infinity ? Infinity : halfSep - lowerAtHalf;

    // Exact global bound when the sole active peer is an LCA sibling with
    // `effectiveLower >= halfSep`: `SINGLE_LCA_PEER_MAX_PULL * width`.
    if (
      activePeers.length === 1 &&
      activePeers[0]!.childIndexAtLca >= 0 &&
      activePeers[0]!.childIndexAtLca !== oneChildAtLca &&
      activePeers[0]!.childIndexAtLca !== otherChildAtLca &&
      effectiveMap.get(activePeers[0]!.part)! >= halfSep
    ) {
      const exactSinglePull: number = SINGLE_LCA_PEER_MAX_PULL * width;
      const nextSMin: number = Math.max(treePullAtHalf, exactSinglePull);
      if (nextSMin < halfSep) return true;
      const nextAsymSingle: number = Math.max(0, exactSinglePull - width / 6);
      if (nextSMin >= sMinMax && nextAsymSingle >= asymMax) return false;
      sMinMax = Math.min(sMinMax, nextSMin);
      asymMax = Math.min(asymMax, nextAsymSingle);
      continue;
    }

    const { extraPull, deltaHalf } = computeAsymBounds(
      context,
      activeSet,
      effectiveMap,
      halfSep,
      prefixFloor,
    );
    if (lowerAtHalf > extraPull && extraPull < Infinity) return true;

    const improvedSMin: boolean = treePullAtHalf < sMinMax;
    const improvedAsym: boolean = deltaHalf < asymMax;
    if (!improvedSMin && !improvedAsym) return false;
    if (improvedSMin) sMinMax = treePullAtHalf;
    if (improvedAsym) asymMax = deltaHalf;
  }
  return false;
}

/**
 * Prove algebraically a certified lower bound on `d_acc(m)` before `domTarget`
 * enters `domNode` when `peer` sits inside `domNode` folded strictly before
 * `domTarget` (or in a 2-child union strictly below `lca`) and `domTarget` is
 * a co-winner (`|w_domTarget| >= |w_peer|`).
 *
 * When every contender subtree folded before `domTarget` stays `>= halfSep`,
 * `peer` retains at least `wPeerMin` before `domTarget` enters, forcing
 * `d_acc(m) >= halfSep - (1 - sqrt(2 * wPeerMin / (1 + wPeerMin))) * domNode.radius`.
 * Any contender subtree below `halfSep` returns `null` so the caller fails closed.
 */
function certifiedDominatorLower(
  peer: ILoftPairContext.IPeerLeaf,
  lca: ILoftComposition.IBlend,
  peerLower: number,
  peerLeaves: readonly ILoftPairContext.IPeerLeaf[],
  leafBounds: readonly number[],
  sMinMax: number,
  halfSep: number,
): number | null {
  const domNode: ILoftComposition.IBlend = peer.dominatorNode!;
  const domTarget: ILoftComposition.IPart = peer.dominatorTarget!;
  const targetChild: number = peer.dominatorTargetChildIndex;
  const peerChild: number = peer.dominatorChildIndex;
  const twoChildBelowLca: boolean = domNode !== lca && domNode.children.length === 2;

  const peerTargetGap: number =
    2 * LOFT_ROOM * Math.min(peer.part.solid.detail, domTarget.solid.detail);
  if (halfSep < peerTargetGap) return null;

  const peerBoundByPart: Map<ILoftComposition.IPart, { readonly lower: number; readonly radius: number }> = new Map();
  for (let j: number = 0; j < peerLeaves.length; ++j)
    peerBoundByPart.set(peerLeaves[j]!.part, {
      lower: leafBounds[j]!,
      radius: peerLeaves[j]!.maxJoinRadius,
    });

  // Sibling leaves inside `targetChild` must stay out of blend & gap range so
  // `targetChild` evaluates to pure `domTarget`.
  const checkTargetClear = (node: ILoftComposition, nodeRadius: number): boolean => {
    if (node.type === "part") {
      if (node === domTarget) return true;
      const info = peerBoundByPart.get(node);
      if (!info) return false;
      const pairGap: number =
        2 * LOFT_ROOM * Math.min(domTarget.solid.detail, node.solid.detail);
      return info.lower >= sMinMax + nodeRadius && info.lower + halfSep >= pairGap;
    }
    const r: number = Math.max(nodeRadius, node.radius);
    for (let i: number = 0; i < node.children.length; ++i)
      if (!checkTargetClear(node.children[i]!, r)) return false;
    return true;
  };
  if (!checkTargetClear(domNode.children[targetChild]!, domNode.radius)) return null;

  const checkGapClear = (node: ILoftComposition): boolean => {
    if (node.type === "part") {
      if (node === peer.part) return true;
      const info = peerBoundByPart.get(node);
      if (!info) return false;
      const pairGap: number =
        2 * LOFT_ROOM * Math.min(peer.part.solid.detail, node.solid.detail);
      return info.lower + peerLower >= pairGap;
    }
    if (node.type === "difference") return false;
    for (let i: number = 0; i < node.children.length; ++i)
      if (!checkGapClear(node.children[i]!)) return false;
    return true;
  };

  let wPeerMin: number = 1;
  const chargeSiblingSubtree = (subtree: ILoftComposition, blendRadius: number): boolean => {
    if (!checkGapClear(subtree)) return false;
    const subLower: number = lowerBoundLoftUnionTree(
      subtree,
      (leaf) => peerBoundByPart.get(leaf)?.lower ?? -Infinity,
      true,
    );
    if (subLower < halfSep) return false;
    const minApart: number = subLower - halfSep;
    if (blendRadius > 0 && minApart < blendRadius) {
      const h: number = 1 - minApart / blendRadius;
      wPeerMin *= 1 - (h * h) / 2;
    }
    return true;
  };

  // Walk down `domNode.children[peerChild]` to `peer`, charging every sibling
  // subtree along `peer`'s path inside `peerChild` at its exact union radius.
  const chargeInsidePeerChild = (node: ILoftComposition): boolean => {
    if (node.type === "part") return node === peer.part;
    if (node.type === "difference") return false;
    let foundIdx: number = -1;
    for (let i: number = 0; i < node.children.length; ++i) {
      if (containsLeaf(node.children[i]!, peer.part)) {
        foundIdx = i;
        break;
      }
    }
    if (foundIdx < 0) return false;
    if (!chargeInsidePeerChild(node.children[foundIdx]!)) return false;
    for (let i: number = 0; i < node.children.length; ++i) {
      if (i === foundIdx) continue;
      if (!chargeSiblingSubtree(node.children[i]!, node.radius)) return false;
    }
    return true;
  };

  if (!chargeInsidePeerChild(domNode.children[peerChild]!)) return null;
  if (!twoChildBelowLca) {
    for (let c: number = 0; c < targetChild; ++c) {
      if (c === peerChild) continue;
      if (!chargeSiblingSubtree(domNode.children[c]!, domNode.radius)) return null;
    }
  }

  if (wPeerMin <= 0) return null;
  const wNeed: number = wPeerMin / (1 + wPeerMin);
  const disc: number = 2 * wNeed;
  const deltaDom: number = disc >= 1 ? 0 : (1 - Math.sqrt(disc)) * domNode.radius;
  const certified: number = halfSep - deltaDom;
  return certified > peerLower ? certified : peerLower;
}

function containsLeaf(node: ILoftComposition, target: ILoftComposition.IPart): boolean {
  if (node.type === "part") return node === target;
  for (let i: number = 0; i < node.children.length; ++i)
    if (containsLeaf(node.children[i]!, target)) return true;
  return false;
}

/**
 * Conservative upper bounds on `(extraPull, deltaHalf)` at any co-winner crossing
 * `|w_one| == |w_other|` given the active leaves and their certified lower bounds.
 */
function computeAsymBounds(
  context: ILoftPairContext,
  activeSet: ReadonlySet<ILoftComposition.IPart>,
  effectiveMap: ReadonlyMap<ILoftComposition.IPart, number>,
  halfSep: number,
  prefixFloor: ReadonlyMap<
    ILoftComposition.IBlend,
    { readonly beforeChild: number; readonly floor: number }
  >,
): { readonly extraPull: number; readonly deltaHalf: number } {
  const { pathOne, pathOther, lca, oneChildAtLca, otherChildAtLca, width } = context;
  let lcaDepth: number = 0;
  while (lcaDepth < pathOne.length && pathOne[lcaDepth]!.node !== lca) ++lcaDepth;
  const wOne: number = minLeafWeightToLca(
    pathOne,
    lcaDepth,
    otherChildAtLca,
    activeSet,
    effectiveMap,
    halfSep,
    prefixFloor,
  );
  const wOther: number = minLeafWeightToLca(
    pathOther,
    lcaDepth,
    oneChildAtLca,
    activeSet,
    effectiveMap,
    halfSep,
    prefixFloor,
  );
  const wMin: number = Math.min(wOne, wOther);
  if (wMin <= 0) return { extraPull: Infinity, deltaHalf: Infinity };
  const wNeed: number = wMin / (1 + wMin);
  const disc: number = 2 * wNeed;
  if (disc >= 1) return { extraPull: 0, deltaHalf: 0 };
  const uMax: number = 1 - Math.sqrt(disc);
  const deltaHalf: number = 0.5 * uMax * width;

  // When neither target child has active siblings strictly below `lca`, `lowerAtHalf`
  // already accounts for `p_1 = pBeforeSecond / width` at `lca`. Over all `p in [0, p_1]`
  // and `u in [p, max(p, uMax)]`, `Q(p, u) = (u + p) / 2 + (1 - u)^3 / 6` has positive
  // partial derivatives, so the exact extra asymmetric pull above `Q(p_1, p_1)` is
  // `max(0, (uMax - p_1)/2 + ((1 - uMax)^3 - (1 - p_1)^3)/6) * width`.
  const noSubPeers: boolean =
    !hasOtherActiveLeaf(lca.children[oneChildAtLca]!, context.onePart, activeSet) &&
    !hasOtherActiveLeaf(lca.children[otherChildAtLca]!, context.otherPart, activeSet) &&
    width > 0;
  if (noSubPeers) {
    const secondChild: number = Math.max(oneChildAtLca, otherChildAtLca);
    const pBeforeSecond: number = prefixUnionPull(
      lca,
      secondChild,
      -1,
      activeSet,
      effectiveMap,
      halfSep,
      prefixFloor,
    );
    const p1: number = pBeforeSecond > 0 ? pBeforeSecond / width : 0;
    if (p1 < 1) {
      if (uMax <= p1) return { extraPull: 0, deltaHalf };
      const a: number = 1 - uMax;
      const b: number = 1 - p1;
      const extra: number = (uMax - p1) / 2 + (a * a * a - b * b * b) / 6;
      return { extraPull: extra > 0 ? extra * width : 0, deltaHalf };
    }
  }
  return { extraPull: deltaHalf, deltaHalf };
}

function hasOtherActiveLeaf(
  node: ILoftComposition,
  ownPart: ILoftComposition.IPart,
  activeSet: ReadonlySet<ILoftComposition.IPart>,
): boolean {
  if (node.type === "part") return node !== ownPart && activeSet.has(node);
  for (let i: number = 0; i < node.children.length; ++i)
    if (hasOtherActiveLeaf(node.children[i]!, ownPart, activeSet)) return true;
  return false;
}

function minLeafWeightToLca(
  path: readonly ILoftPairContext.IPathStep[],
  lcaDepth: number,
  otherChildAtLca: number,
  activeSet: ReadonlySet<ILoftComposition.IPart>,
  effectiveMap: ReadonlyMap<ILoftComposition.IPart, number>,
  halfSep: number,
  prefixFloor: ReadonlyMap<
    ILoftComposition.IBlend,
    { readonly beforeChild: number; readonly floor: number }
  >,
): number {
  let w: number = 1;
  for (let d: number = path.length - 1; d > lcaDepth; --d) {
    const { node, childIndex } = path[d]!;
    const pBefore: number = prefixUnionPull(
      node,
      childIndex,
      -1,
      activeSet,
      effectiveMap,
      halfSep,
      prefixFloor,
    );
    if (pBefore > -Infinity) {
      if (node.radius <= 0 || pBefore >= node.radius) return 0;
      const hMin: number = pBefore <= 0 ? 1 : 1 - pBefore / node.radius;
      w *= (hMin * hMin) / 2;
    }
    for (let j: number = childIndex + 1; j < node.children.length; ++j)
      if (subtreeHasActive(node.children[j]!, activeSet)) w *= 0.5;
  }
  const { node: lcaNode, childIndex: ownChild } = path[lcaDepth]!;
  const pBeforeLca: number = prefixUnionPull(
    lcaNode,
    ownChild,
    otherChildAtLca,
    activeSet,
    effectiveMap,
    halfSep,
    prefixFloor,
  );
  if (pBeforeLca > -Infinity) {
    if (lcaNode.radius <= 0 || pBeforeLca >= lcaNode.radius) return 0;
    const hMin: number = pBeforeLca <= 0 ? 1 : 1 - pBeforeLca / lcaNode.radius;
    w *= (hMin * hMin) / 2;
  }
  if (ownChild < otherChildAtLca) {
    for (let j: number = ownChild + 1; j < otherChildAtLca; ++j)
      if (subtreeHasActive(lcaNode.children[j]!, activeSet)) w *= 0.5;
  }
  return w;
}

/**
 * Pull below `halfSep` of active children `0 .. end - 1` (excluding `skipChild`),
 * or `-Infinity` if no child in that prefix is active.
 */
function prefixUnionPull(
  node: ILoftComposition.IBlend,
  end: number,
  skipChild: number,
  activeSet: ReadonlySet<ILoftComposition.IPart>,
  effectiveMap: ReadonlyMap<ILoftComposition.IPart, number>,
  halfSep: number,
  prefixFloor: ReadonlyMap<
    ILoftComposition.IBlend,
    { readonly beforeChild: number; readonly floor: number }
  >,
): number {
  let acc: number = Infinity;
  for (let j: number = 0; j < end; ++j) {
    if (j === skipChild) continue;
    const childVal: number = lowerBoundLoftUnionTree(
      node.children[j]!,
      (leaf) => (activeSet.has(leaf) ? effectiveMap.get(leaf)! : Infinity),
      true,
      prefixFloor,
    );
    if (childVal === Infinity) continue;
    if (childVal === -Infinity) return Infinity;
    if (acc === Infinity) {
      acc = childVal;
    } else {
      const low: number = acc <= childVal ? acc : childVal;
      const apart: number = Math.abs(acc - childVal);
      if (node.radius <= 0 || apart >= node.radius) acc = low;
      else {
        const h: number = 1 - apart / node.radius;
        acc = low - (h * h * h * node.radius) / 6;
      }
    }
  }
  if (acc === Infinity) return -Infinity;
  const floorEntry = prefixFloor.get(node);
  if (floorEntry !== undefined && floorEntry.beforeChild === end && acc < floorEntry.floor)
    acc = floorEntry.floor;
  return halfSep - acc;
}

function subtreeHasActive(
  node: ILoftComposition,
  activeSet: ReadonlySet<ILoftComposition.IPart>,
): boolean {
  if (node.type === "part") return activeSet.has(node);
  for (let i: number = 0; i < node.children.length; ++i)
    if (subtreeHasActive(node.children[i]!, activeSet)) return true;
  return false;
}

function enclosePartAt(
  part: ILoftComposition.IPart,
  cx: number,
  cy: number,
  cz: number,
  rPad: number,
): { readonly distance: number; readonly lower: number; readonly upper: number } | null {
  const local = enterLoftFrame(part.frame, cx, cy, cz);
  const reading: ILoftSolidReading | null = readLoftSolid(
    part,
    local[0],
    local[1],
    local[2],
    Infinity,
  );
  if (!reading || reading.distance === -Infinity || reading.distance === Infinity) return null;
  const rise: number = part.solid.rise;
  const signed: number = reading.distance + riseOfReading(part.solid, reading);
  const margin: number = rPad + rise + RISE_ROUNDING * (Math.abs(signed) + rise);
  return {
    distance: reading.distance,
    lower: signed - margin,
    upper: signed + margin,
  };
}

/** Exact tangent-plane curvature lift subtracted inside `finishLoftSolidReading`. */
function riseOfReading(
  solid: ILoftSolid,
  { vertices, shares }: ILoftSolidReading,
): number {
  const { positions, normals } = solid;
  const v0: number = vertices[0];
  const v1: number = vertices[1];
  const v2: number = vertices[2];
  const w0: number = shares[0];
  const s1: number = shares[1];
  const s2: number = shares[2];
  const p0: number = 3 * v0;
  const p1: number = 3 * v1;
  const p2: number = 3 * v2;
  const x0: number = positions[p0]!;
  const y0: number = positions[p0 + 1]!;
  const z0: number = positions[p0 + 2]!;
  const x1: number = positions[p1]!;
  const y1: number = positions[p1 + 1]!;
  const z1: number = positions[p1 + 2]!;
  const x2: number = positions[p2]!;
  const y2: number = positions[p2 + 1]!;
  const z2: number = positions[p2 + 2]!;
  const wn0x: number = w0 * normals[p0]!;
  const wn0y: number = w0 * normals[p0 + 1]!;
  const wn0z: number = w0 * normals[p0 + 2]!;
  const wn1x: number = s1 * normals[p1]!;
  const wn1y: number = s1 * normals[p1 + 1]!;
  const wn1z: number = s1 * normals[p1 + 2]!;
  const wn2x: number = s2 * normals[p2]!;
  const wn2y: number = s2 * normals[p2 + 1]!;
  const wn2z: number = s2 * normals[p2 + 2]!;
  const nx: number = wn0x + wn1x + wn2x;
  const ny: number = wn0y + wn1y + wn2y;
  const nz: number = wn0z + wn1z + wn2z;
  const fx: number = w0 * x0 + s1 * x1 + s2 * x2;
  const fy: number = w0 * y0 + s1 * y1 + s2 * y2;
  const fz: number = w0 * z0 + s1 * z1 + s2 * z2;
  let heights: number = 0;
  heights += wn0x * x0;
  heights += wn0y * y0;
  heights += wn0z * z0;
  heights += wn1x * x1;
  heights += wn1y * y1;
  heights += wn1z * z1;
  heights += wn2x * x2;
  heights += wn2y * y2;
  heights += wn2z * z2;
  return (heights - nx * fx - ny * fy - nz * fz) / 2;
}

function pointBoxDistance(
  box: ILoftPairContext.IWorldBox,
  x: number,
  y: number,
  z: number,
): number {
  const dx: number = x < box.minX ? box.minX - x : x > box.maxX ? x - box.maxX : 0;
  const dy: number = y < box.minY ? box.minY - y : y > box.maxY ? y - box.maxY : 0;
  const dz: number = z < box.minZ ? box.minZ - z : z > box.maxZ ? z - box.maxZ : 0;
  return hypotBinary64(dx, dy, dz);
}

function distance3(x: number, y: number, z: number, p: Vector): number {
  return hypotBinary64(x - p[0], y - p[1], z - p[2]);
}

function distanceSquared3(a: Vector, b: Vector): number {
  const dx: number = a[0] - b[0];
  const dy: number = a[1] - b[1];
  const dz: number = a[2] - b[2];
  return dx * dx + dy * dy + dz * dz;
}

function midpoint(a: Vector, b: Vector): Vector {
  return [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
}
