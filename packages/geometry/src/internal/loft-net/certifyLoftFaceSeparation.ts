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
import { certifyLoftChildGaps } from "./certifyLoftChildGaps";
import { lowerBoundLoftHold } from "./lowerBoundLoftHold";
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
 * Exact closed-form base coefficient for a sole active peer nested inside
 * either target child (`union(R, union(R_sub, peer, target), otherTarget)` or
 * symmetric order) with unit holds on all three leaves:
 * `halfSep <= R_sub / 12 + NESTED_SOLE_PEER_UNIT_HOLD_BASE * R`.
 */
const NESTED_SOLE_PEER_UNIT_HOLD_BASE: number =
  (1 - Math.sqrt(2 / 3)) / 2 + powBinary64(2 / 3, 1.5) / 6;
/**
 * Interval-certified ceiling table for the 3-vector coupled upper bound on
 * `halfSep / width` of `union(R, peer, first, second)` with unit hold on `peer`
 * and `seatedLowerOne / width <= knot / 32` (`knot = 0..7`), generated from the
 * 160x64x64 interval enclosure over `blendLoftReadings` on `c_12 in [-1, -0.2]`,
 * `w_1 in [0.5, 1]`, `alpha in [0, 1]` and rounded upward at `1e-9`.
 */
const SINGLE_LCA_PEER_COUPLED_KNOTS: readonly number[] = [
  0.254556123,
  0.255040987,
  0.255636346,
  0.256369225,
  0.257300289,
  0.258505799,
  0.260123731,
  0.262374439,
];
/**
 * Universal global maximum pull ratio for `union(R, peer, first, second)` over
 * all `holds in [0, 1]`, all `R_1, R_2 <= R`, and all `d_peer`, `d_first`, `d_second`
 * when `peer` is a single LCA sibling folded before `first` and `second` (`sup = 0.2825`).
 */
const SINGLE_LCA_PEER_ANY_HOLD_MAX_PULL: number = 0.285;
/**
 * Universal maximum pull ratio `(d_lca - d_blend) / R` at a pure-union ancestor
 * strictly above `lca` with one active sibling leaf `sib`: since two co-winners
 * inside `lca` beat `sib`, `W_lca >= 2 * W_sib` (`wb >= 2/3`), forcing pull
 * `<= 0.1285 * R < 0.130 * R` over all holds in `[0, 1]` and all `d_sib`.
 */
const ANCESTOR_SINGLE_PEER_MAX_PULL: number = 0.13;

/**
 * Exact closed-form upper bound on `halfSep / width` for `union(R, acc0, first, second)`
 * with unit holds (`h = 1`) on `acc0`, `first` and `second` when some peer leaf inside
 * `acc0` retains weight fraction `>= alpha` (`alpha in (0, 1]`).
 *
 * At `alpha = 1` this reduces identically to `SINGLE_LCA_PEER_MAX_PULL`.
 */
function preTargetUnitHoldPullRatio(alpha: number): number {
  const h1Min: number = Math.sqrt((2 * alpha) / (1 + alpha));
  const p1: number = 1 - h1Min + (h1Min * h1Min * h1Min) / 6;
  const h2Min: number = Math.sqrt((2 * alpha) / (1 + 2 * alpha));
  return (p1 + (1 - h2Min) + (h2Min * h2Min * h2Min) / 3) / 2;
}

/**
 * Sound piecewise-linear upper bound on `halfSep / width` for `union(R, acc0, first, second)`
 * over all holds in `[0, 1]` and all radii `R_1, R_2 <= R` when some peer inside `acc0`
 * holds certified weight fraction `>= alpha` (`alpha in [0.20, 1]`), verified strictly
 * above the decoupled supremum on `[0.20, 1]`.
 */
function preTargetAnyHoldPullRatio(alpha: number): number {
  if (alpha >= 0.7) return SINGLE_LCA_PEER_ANY_HOLD_MAX_PULL + 0.14 * (1 - alpha);
  if (alpha >= 0.5) return 0.327 + 0.26 * (0.7 - alpha);
  if (alpha >= 0.3) return 0.379 + 0.58 * (0.5 - alpha);
  return 0.495 + 0.92 * (0.3 - alpha);
}

/**
 * Inverse of smoothstep `h^2 * (3 - 2*h) = target` on `[0, 1]`, giving the
 * exact lower bound on `h = 1 - apart / R` when `beside >= target` over
 * arbitrary `holds in [0, 1]`.
 */
function minHForPassage(target: number): number {
  if (target <= 0) return 0;
  if (target >= 1) return 1;
  let lo: number = 0;
  let hi: number = 1;
  for (let i: number = 0; i < 28; ++i) {
    const mid: number = 0.5 * (lo + hi);
    if (mid * mid * (3 - 2 * mid) < target) lo = mid;
    else hi = mid;
  }
  return lo;
}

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
  const canRule3: boolean = allowNoBridge && pureUnionPath;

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
      // When seated on a union fillet (`lowerOne > 0 && lowerOther > 0`), the segment-exit
      // closest-point theorem gives `s_1 + s_2 >= lowerOther + lowerOne` symmetrically
      // regardless of which target is nearer, with `||m - p*|| <= max(0, sMin - min(lowerOne, lowerOther))`.
      // Unseated or slightly inside faces require `lowerOther > upperOne` and fall back to `lowerOther - filletPad`.
      if (canRule3 && (lowerOther > upperOne || lowerOne > 0)) {
        const seatedFillet: boolean =
          lowerOne > 0 &&
          isSeatedUnionPoint(tree, cx, cy, cz, minCell, width, rPad, Math.min(lowerOne, lowerOther));
        if (seatedFillet || lowerOther > upperOne) {
          const filletPad: number = Math.max(-lowerSurf, upperSurf);
          const dSep: number = seatedFillet
            ? lowerOther + lowerOne
            : lowerOther - filletPad;
          const centerOffset: number = seatedFillet ? rPad : rPad + filletPad;
          const seatedLowerMin: number = seatedFillet ? Math.min(lowerOne, lowerOther) : 0;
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
              seatedLowerMin,
              oneBounds.signed,
              otherBounds.signed,
              dSep,
            )
          )
            continue;
        }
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
        if (
          pairLower > 0 &&
          isDominatedByPeer(joinedDominators, cx, cy, cz, rPad, pairLower, context.holdMinimaOf)
        )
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
        context.holdMinimaOf,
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
  holdMinimaOf: (part: ILoftComposition.IPart) => Float64Array | null,
): boolean {
  for (let i: number = 0; i < dominators.length; ++i) {
    const { part, box } = dominators[i]!;
    if (pointBoxDistance(box, cx, cy, cz) - rPad - part.solid.rise >= pairLower)
      continue;
    const bounds = enclosePartAt(part, cx, cy, cz, rPad);
    if (
      bounds &&
      bounds.upper < pairLower &&
      hasUnitHoldInBall(part, cx, cy, cz, rPad, bounds.signed, undefined, holdMinimaOf)
    )
      return true;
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
  holdMinimaOf: (part: ILoftComposition.IPart) => Float64Array | null,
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
  if (allowNoBridge && (dOther > dOne || dOne > 0)) {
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
        if (
          r &&
          r.distance > -Infinity &&
          r.distance < pairLower &&
          hasUnitHoldInBall(part, cx, cy, cz, 0, r.distance + riseOfReading(part.solid, r), undefined, holdMinimaOf)
        )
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
  oneSigned: number,
  otherSigned: number,
  dSep: number,
): boolean {
  const {
    width,
    onePart,
    otherPart,
    lca,
    pathOne,
    oneChildAtLca,
    otherChildAtLca,
    peerLeaves,
    maxUnionPull,
    holdMinimaOf,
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

  // Tighten initial `sMinMax` using cheap box distances only: any peer leaf whose
  // bounding box stays above `maxUnionPull` (and out of gap range) throughout the
  // global pull ball contributes at most the monotone shifted lower bound
  // `boxLower - maxUnionPull` in `lowerBoundLoftUnionTree`.
  let sMinMax: number = maxUnionPull;
  if (maxUnionPull < Infinity) {
    const initBallR: number =
      centerOffset +
      Math.max(
        Math.max(0, maxUnionPull - seatedLowerOne),
        Math.max(0, (width - dSep) / 2) + seatedLowerOne,
      );
    const shiftedLowers: Map<ILoftComposition.IPart, number> = new Map();
    for (let i: number = 0; i < peerLeaves.length; ++i) {
      const peer: ILoftPairContext.IPeerLeaf = peerLeaves[i]!;
      const boxLower: number =
        pointBoxDistance(peer.box, cx, cy, cz) - peer.part.solid.rise - initBallR;
      const gapNeed: number =
        2 * LOFT_ROOM * Math.min(peer.part.solid.detail, maxTargetDetail);
      if (boxLower > maxUnionPull && boxLower >= gapNeed) {
        shiftedLowers.set(peer.part, boxLower - maxUnionPull);
      }
    }
    if (shiftedLowers.size > 0) {
      const localPull: number = -lowerBoundLoftUnionTree(
        tree,
        (leaf) => shiftedLowers.get(leaf) ?? 0,
        false,
      );
      if (localPull < sMinMax) sMinMax = Math.max(width / 6, localPull);
    }
  }
  let asymMax: number = width / 2;
  const leafBounds: number[] = new Array<number>(peerLeaves.length);
  const leafSigned: number[] = new Array<number>(peerLeaves.length);
  const effectiveMap: Map<ILoftComposition.IPart, number> = new Map();

  for (let iter: number = 0; iter <= peerLeaves.length + 2; ++iter) {
    const baseBallR: number = centerOffset + Math.max(0, sMinMax - seatedLowerOne);
    const sUpper: number = sMinMax + 2 * asymMax;
    // If `onePart` can drop below unit hold inside `B(c, baseBallR)` where `d_one <= 0`,
    // any such point satisfies `|d_one(p*)| <= baseBallR - seatedLowerOne`, so its nearest
    // surface point on `onePart` lies within `baseBallR + (baseBallR - seatedLowerOne) + rise`
    // of `c`. Only then can a crossing enter `d_one <= 0` up to `(width - dSep) / 2` deep.
    const oneUnitHold: boolean = hasUnitHoldInBall(
      onePart,
      cx,
      cy,
      cz,
      baseBallR,
      oneSigned,
      sUpper,
      holdMinimaOf,
    );
    const canEnterOne: boolean =
      baseBallR >= seatedLowerOne &&
      !oneUnitHold &&
      !hasUnitHoldInBall(
        onePart,
        cx,
        cy,
        cz,
        baseBallR,
        oneSigned,
        baseBallR - seatedLowerOne + onePart.solid.rise,
        holdMinimaOf,
      );
    const maxOneDist: number = canEnterOne
      ? Math.max(Math.max(0, sMinMax - seatedLowerOne), Math.max(0, (width - dSep) / 2) + seatedLowerOne)
      : Math.max(0, sMinMax - seatedLowerOne);
    const ballR: number = centerOffset + maxOneDist;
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
      leafSigned[i] = signed;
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

    // By `blendLoftReadings` (`apart >= radius && gap.filled === 0 => return low`),
    // an LCA child `c` strictly before both targets is dropped unchanged if an
    // earlier pure-union child already sits at least `width` below `c` everywhere
    // in `B(c, ballR)` with zero pairwise gap fill.
    const firstTargetChild: number = Math.min(oneChildAtLca, otherChildAtLca);
    if (activePeers.length > 1 && firstTargetChild > 1) {
      let bestPrefixUpper: number = Infinity;
      let bestPrefixLower: number = -Infinity;
      let bestPrefixDetail: number = 0;
      const screenedChildren: Set<number> = new Set();
      for (let child: number = 0; child < firstTargetChild; ++child) {
        let childHasAny: boolean = false;
        let childMinLower: number = Infinity;
        let childMaxDetail: number = 0;
        let childMinUpper: number = Infinity;
        let childPureSingle: boolean = true;
        let childActiveCount: number = 0;
        for (let k: number = 0; k < activePeers.length; ++k) {
          const peer: ILoftPairContext.IPeerLeaf = activePeers[k]!;
          if (peer.childIndexAtLca !== child) continue;
          childHasAny = true;
          ++childActiveCount;
          const idx: number = activeIndices[k]!;
          const low: number = leafBounds[idx]!;
          const rise: number = peer.part.solid.rise;
          const up: number =
            leafSigned[idx]! + ballR + rise + RISE_ROUNDING * (Math.abs(leafSigned[idx]!) + rise);
          if (low < childMinLower) childMinLower = low;
          if (up < childMinUpper) childMinUpper = up;
          if (peer.part.solid.detail > childMaxDetail) childMaxDetail = peer.part.solid.detail;
        }
        if (!childHasAny) continue;
        if (childActiveCount > 1) childPureSingle = false;
        if (
          bestPrefixUpper < Infinity &&
          childMinLower >= bestPrefixUpper + width &&
          childMinLower + bestPrefixLower >=
            2 * LOFT_ROOM * Math.min(childMaxDetail, bestPrefixDetail)
        ) {
          screenedChildren.add(child);
          continue;
        }
        if (childPureSingle && childMinUpper < bestPrefixUpper) {
          bestPrefixUpper = childMinUpper;
          bestPrefixLower = childMinLower;
          bestPrefixDetail = childMaxDetail;
        }
      }
      if (screenedChildren.size > 0) {
        let write: number = 0;
        for (let k: number = 0; k < activePeers.length; ++k) {
          if (screenedChildren.has(activePeers[k]!.childIndexAtLca)) continue;
          activePeers[write] = activePeers[k]!;
          activeIndices[write] = activeIndices[k]!;
          ++write;
        }
        activePeers.length = write;
        activeIndices.length = write;
      }
    }

    if (activePeers.length === 0) return true;

    effectiveMap.clear();
    effectiveMap.set(onePart, halfSep);
    effectiveMap.set(otherPart, halfSep);
    const gapLowerMap: Map<ILoftComposition.IPart, number> = new Map([
      [onePart, halfSep],
      [otherPart, halfSep],
    ]);
    const activeSet: Set<ILoftComposition.IPart> = new Set([onePart, otherPart]);
    const prefixFloor: Map<
      ILoftComposition.IBlend,
      { readonly beforeChild: number; readonly floor: number }
    > = new Map();

    // Never assume `d_q >= halfSep` for a peer leaf unless proved by algebraic
    // weight dominance inside `domNode`. Unit-hold peers tighten the floor to
    // `sqrt(2 * wNeed)`; peers with hold drops keep the true `d_peer` floor for
    // gap-freedom checks and the exact Step-1 `0.15 * R` surrogate for tree pulls.
    const peerUnitHolds: boolean[] = new Array<boolean>(activePeers.length);
    for (let k: number = 0; k < activePeers.length; ++k) {
      const peer: ILoftPairContext.IPeerLeaf = activePeers[k]!;
      const idx: number = activeIndices[k]!;
      const rawLower: number = leafBounds[idx]!;
      const unitHold: boolean = hasUnitHoldInBall(
        peer.part,
        cx,
        cy,
        cz,
        ballR,
        leafSigned[idx]!,
        sUpper,
        holdMinimaOf,
      );
      peerUnitHolds[k] = unitHold;
      activeSet.add(peer.part);
      if (rawLower >= halfSep) {
        effectiveMap.set(peer.part, rawLower);
        gapLowerMap.set(peer.part, rawLower);
        continue;
      }
      const certified =
        peer.dominatorNode !== null && peer.dominatorTarget !== null
          ? certifiedDominatorLower(
              peer,
              lca,
              rawLower,
              peerLeaves,
              leafBounds,
              sMinMax,
              halfSep,
              unitHold,
            )
          : null;
      if (certified !== null) {
        effectiveMap.set(peer.part, certified.treeLower);
        gapLowerMap.set(peer.part, certified.peerLower);
        const domNode: ILoftComposition.IBlend = peer.dominatorNode!;
        const targetChild: number = peer.dominatorTargetChildIndex;
        if (peer.dominatorChildIndex < targetChild) {
          const prev = prefixFloor.get(domNode);
          if (!prev || certified.treeLower > prev.floor)
            prefixFloor.set(domNode, { beforeChild: targetChild, floor: certified.treeLower });
        }
      } else {
        effectiveMap.set(peer.part, rawLower);
        gapLowerMap.set(peer.part, rawLower);
      }
    }

    // Nested unions measure gaps between child readings. Both target leaves
    // must still contribute at a co-winner, so each limits its child's cell.
    const nested = activeSet.size > 2 && lca.children.some((child) => child.type !== "part");
    if (nested && !certifyLoftChildGaps(lca, gapLowerMap, [onePart, otherPart])) return false;

    // Single-leaf pure-union ancestors strictly above `lca`
    // only blend with the whole `lca` reading (multiplying `w_one` and `w_other`
    // identically) and have `gap.behind <= 1/2`, so their worst-case `gap.filled`
    // pull (`<= LOFT_ROOM * detail`) is charged directly into `pAfter` below.
    const ancestorAboveLca: Set<ILoftComposition.IPart> = new Set();
    for (let k: number = 0; k < activePeers.length; ++k) {
      if (activePeers[k]!.childIndexAtLca < 0) ancestorAboveLca.add(activePeers[k]!.part);
    }
    const activeList: ILoftComposition.IPart[] = Array.from(activeSet);
    const ancestorGapRisk: Set<ILoftComposition.IPart> = new Set();
    for (let a: number = 0; a < activeList.length; ++a) {
      const pa: ILoftComposition.IPart = activeList[a]!;
      const la: number = gapLowerMap.get(pa)!;
      const aAbove: boolean = ancestorAboveLca.has(pa);
      for (let b: number = a + 1; b < activeList.length; ++b) {
        const pb: ILoftComposition.IPart = activeList[b]!;
        const lb: number = gapLowerMap.get(pb)!;
        const pairGapAB: number =
          2 * LOFT_ROOM * Math.min(pa.solid.detail, pb.solid.detail);
        if (la + lb < pairGapAB) {
          const bAbove: boolean = ancestorAboveLca.has(pb);
          if (!aAbove && !bAbove && !nested) return false;
          if (aAbove) ancestorGapRisk.add(pa);
          if (bAbove) ancestorGapRisk.add(pb);
        }
      }
    }

    const lowerAtHalf: number =
      ancestorGapRisk.size === 0
        ? lowerBoundLoftUnionTree(
            tree,
            (leaf) => effectiveMap.get(leaf) ?? Infinity,
            true,
            prefixFloor,
          )
        : -Infinity;
    const treePullAtHalf: number =
      lowerAtHalf === -Infinity ? Infinity : halfSep - lowerAtHalf;

    // Children of `lca` strictly after `max(oneChildAtLca, otherChildAtLca)` and
    // sibling branches of pure-union ancestors strictly above `lca` multiply
    // `w_one` and `w_other` identically (never changing `w_one / w_other`) and can
    // only pull `d_before` down to `<= 0` when `d_before <= pAfter`. Charge their
    // exact authored-order pull into `pAfter` and analyze the remaining pre/in-target
    // peers inside `lca` against `halfSep - pAfter`.
    const lastTargetChild: number = Math.max(oneChildAtLca, otherChildAtLca);
    let lcaDepth: number = 0;
    while (lcaDepth < pathOne.length && pathOne[lcaDepth]!.node !== lca) ++lcaDepth;
    let pAfter: number = 0;
    let preTargetPeers: readonly ILoftPairContext.IPeerLeaf[] = activePeers;
    let preTargetIndices: readonly number[] = activeIndices;
    let preTargetUnitHolds: readonly boolean[] = peerUnitHolds;
    const postChildLowers: number[] = [];
    for (let j: number = lastTargetChild + 1; j < lca.children.length; ++j) {
      if (!subtreeHasActive(lca.children[j]!, activeSet)) continue;
      const subLow: number = lowerBoundLoftUnionTree(
        lca.children[j]!,
        (leaf) => (activeSet.has(leaf) ? effectiveMap.get(leaf)! : Infinity),
        true,
        prefixFloor,
      );
      if (subLow === -Infinity) {
        pAfter = Infinity;
        break;
      }
      postChildLowers.push(subLow);
    }
    const ancestorLevels: {
      readonly radius: number;
      readonly childIndex: number;
      readonly children: readonly (number | null)[];
      readonly singleActiveLeaf: boolean;
      readonly singleUnitHold: boolean;
      readonly gapPull: number;
    }[] = [];
    let hasAbovePeers: boolean = false;
    for (let d: number = lcaDepth - 1; pAfter < Infinity && d >= 0; --d) {
      const { node, childIndex } = pathOne[d]!;
      const children: (number | null)[] = new Array<number | null>(node.children.length).fill(null);
      let activeLeafCount: number = 0;
      let levelGapRisk: boolean = false;
      let singleLeafDetail: number = 0;
      let singleUnitHold: boolean = false;
      for (let j: number = 0; j < node.children.length; ++j) {
        if (j === childIndex) continue;
        const countInChild: number = countActiveLeaves(node.children[j]!, activeSet);
        if (countInChild === 0) continue;
        activeLeafCount += countInChild;
        if (ancestorGapRisk.size > 0) {
          for (const riskLeaf of ancestorGapRisk) {
            if (containsLeaf(node.children[j]!, riskLeaf)) {
              levelGapRisk = true;
              singleLeafDetail = Math.max(singleLeafDetail, riskLeaf.solid.detail);
            }
          }
        }
        const subLow: number = lowerBoundLoftUnionTree(
          node.children[j]!,
          (leaf) => (activeSet.has(leaf) ? effectiveMap.get(leaf)! : Infinity),
          true,
          prefixFloor,
        );
        if (subLow === -Infinity) {
          pAfter = Infinity;
          break;
        }
        children[j] = subLow;
      }
      if (activeLeafCount > 0) {
        if (levelGapRisk && activeLeafCount > 1) {
          pAfter = Infinity;
          break;
        }
        if (activeLeafCount === 1 && levelGapRisk) {
          for (let k: number = 0; k < activePeers.length; ++k) {
            const peerPart: ILoftComposition.IPart = activePeers[k]!.part;
            if (ancestorGapRisk.has(peerPart) && containsLeaf(node, peerPart)) {
              singleUnitHold = peerUnitHolds[k]!;
              break;
            }
          }
        }
        hasAbovePeers = true;
        ancestorLevels.push({
          radius: node.radius,
          childIndex,
          children,
          singleActiveLeaf: activeLeafCount === 1,
          singleUnitHold,
          gapPull: levelGapRisk ? LOFT_ROOM * singleLeafDetail : 0,
        });
      }
    }
    if ((postChildLowers.length > 0 || hasAbovePeers) && pAfter < Infinity) {
      const foldOne = (a: number, b: number, r: number): number => {
        const low: number = a <= b ? a : b;
        const apart: number = Math.abs(a - b);
        if (r > 0 && apart < r) {
          const h: number = 1 - apart / r;
          return low - (h * h * h * r) / 6;
        }
        return low;
      };
      const foldPost = (startVal: number): number => {
        let acc: number = startVal;
        for (let j: number = 0; j < postChildLowers.length; ++j)
          acc = foldOne(acc, postChildLowers[j]!, width);
        for (let lvl: number = 0; lvl < ancestorLevels.length; ++lvl) {
          const { radius, childIndex, children, singleActiveLeaf, singleUnitHold, gapPull } =
            ancestorLevels[lvl]!;
          let levelAcc: number = Infinity;
          for (let j: number = 0; j < children.length; ++j) {
            const val: number | null = j === childIndex ? acc : children[j]!;
            if (val === null) continue;
            levelAcc = levelAcc === Infinity ? val : foldOne(levelAcc, val, radius);
          }
          if (singleActiveLeaf) {
            const bounded: number = acc - ANCESTOR_SINGLE_PEER_MAX_PULL * radius;
            if (bounded > levelAcc) levelAcc = bounded;
          }
          // When a single ancestor leaf has unit hold, `W_lca >= 2/3` and `gap.behind <= 1/2`
          // force `d_sib >= acc`, so `d_sib + acc >= 2 * acc >= 2 * gapPull` precludes gap-fill.
          const effectiveGapPull: number =
            singleActiveLeaf && singleUnitHold && acc >= gapPull ? 0 : gapPull;
          acc = levelAcc - effectiveGapPull;
        }
        return acc;
      };
      if (foldPost(0) < 0) {
        let lo: number = 0;
        let hi: number = Math.max(width, maxUnionPull);
        if (foldPost(hi) <= 0) {
          pAfter = Infinity;
        } else {
          for (let b: number = 0; b < 24; ++b) {
            const mid: number = 0.5 * (lo + hi);
            if (foldPost(mid) <= 0) lo = mid;
            else hi = mid;
          }
          pAfter = hi;
        }
      }
      if (pAfter < Infinity) {
        const keptPeers: ILoftPairContext.IPeerLeaf[] = [];
        const keptIndices: number[] = [];
        const keptHolds: boolean[] = [];
        for (let k: number = 0; k < activePeers.length; ++k) {
          const cIdx: number = activePeers[k]!.childIndexAtLca;
          if (cIdx < 0 || cIdx > lastTargetChild) continue;
          keptPeers.push(activePeers[k]!);
          keptIndices.push(activeIndices[k]!);
          keptHolds.push(peerUnitHolds[k]!);
        }
        preTargetPeers = keptPeers;
        preTargetIndices = keptIndices;
        preTargetUnitHolds = keptHolds;
      }
    }

    // If every active peer was post-target or strictly above `lca`, only the pair
    // `(one, other)` remains inside `lca`: `d_lca >= halfSep - width / 6`.
    // Even when pre/in-target peers remain active inside `lca` (for example a distant
    // nested leaf kept active only by a larger ancestor radius), `lowerBoundLoftUnionTree`
    // on `lca` alone plus `pAfter` gives a tighter valid pull bound than `treePullAtHalf`.
    if (pAfter < Infinity) {
      const lcaPull: number =
        preTargetPeers.length === 0
          ? width / 6 + pAfter
          : (() => {
              const lcaLow: number = lowerBoundLoftUnionTree(
                lca,
                (leaf) => (activeSet.has(leaf) ? effectiveMap.get(leaf)! : Infinity),
                true,
                prefixFloor,
              );
              return lcaLow === -Infinity ? Infinity : halfSep - lcaLow + pAfter;
            })();
      if (lcaPull < halfSep) return true;
      if (preTargetPeers.length === 0 && lcaPull < sMinMax) {
        sMinMax = lcaPull;
        continue;
      }
      if (lcaPull < sMinMax) {
        const nextAsymLca: number = Math.max(0, lcaPull - width / 6);
        sMinMax = lcaPull;
        if (nextAsymLca < asymMax) asymMax = nextAsymLca;
        // Recompute the peer and material bounds in the smaller ball.
        continue;
      }
    }

    // Exact global bound when every remaining peer inside `lca` is either:
    // - a sole LCA sibling before both targets (or >= halfSep with unit hold),
    // - a sole peer folded before `firstTarget` inside `firstTargetChild` (nested 2-step), or
    // - multiple LCA siblings strictly before both targets (pigeonhole + dominant-prefix `alpha`).
    if (
      pAfter < Infinity &&
      preTargetPeers.length === 1 &&
      preTargetPeers[0]!.childIndexAtLca >= 0
    ) {
      const solePeer: ILoftPairContext.IPeerLeaf = preTargetPeers[0]!;
      const soleUnitHold: boolean = preTargetUnitHolds[0]!;
      const isSiblingAtLca: boolean =
        solePeer.childIndexAtLca !== oneChildAtLca &&
        solePeer.childIndexAtLca !== otherChildAtLca;
      const isBeforeTargets: boolean = solePeer.childIndexAtLca < firstTargetChild;
      if (isSiblingAtLca && soleUnitHold && effectiveMap.get(solePeer.part)! >= halfSep) {
        let exactSinglePull: number = SINGLE_LCA_PEER_MAX_PULL * width;
        if (width > 0 && halfSep - pAfter <= exactSinglePull && halfSep - pAfter > 0.25 * width) {
          const knot: number = seatedLowerOne >= 0 ? Math.ceil((seatedLowerOne / width) * 32) : 8;
          const coupledBound: number =
            (knot < SINGLE_LCA_PEER_COUPLED_KNOTS.length
              ? SINGLE_LCA_PEER_COUPLED_KNOTS[knot]!
              : SINGLE_LCA_PEER_MAX_PULL) * width;
          if (coupledBound < exactSinglePull) exactSinglePull = coupledBound;
        }
        const totalPull: number = exactSinglePull + pAfter;
        if (totalPull < halfSep) return true;
        const nextAsymSingle: number = Math.max(0, totalPull - width / 6);
        if (totalPull >= sMinMax && nextAsymSingle >= asymMax) return false;
        sMinMax = Math.min(sMinMax, totalPull);
        asymMax = Math.min(asymMax, nextAsymSingle);
        continue;
      }
      if (isSiblingAtLca && isBeforeTargets && solePeer.dominatorNode === lca) {
        const anyHoldPull: number = SINGLE_LCA_PEER_ANY_HOLD_MAX_PULL * width + pAfter;
        if (anyHoldPull < halfSep) return true;
        const nextAsymSingle: number = Math.max(0, anyHoldPull - width / 6);
        if (anyHoldPull >= sMinMax && nextAsymSingle >= asymMax) return false;
        sMinMax = Math.min(sMinMax, anyHoldPull);
        asymMax = Math.min(asymMax, nextAsymSingle);
        continue;
      }
      if (
        (solePeer.childIndexAtLca === firstTargetChild ||
          solePeer.childIndexAtLca === lastTargetChild) &&
        solePeer.dominatorNode !== null &&
        solePeer.dominatorNode.type === "union" &&
        (solePeer.dominatorTarget === onePart || solePeer.dominatorTarget === otherPart)
      ) {
        const otherUnitHold: boolean =
          soleUnitHold &&
          oneUnitHold &&
          hasUnitHoldInBall(
            otherPart,
            cx,
            cy,
            cz,
            ballR,
            otherSigned,
            sUpper,
            holdMinimaOf,
          );
        const domRadius: number = solePeer.dominatorNode.radius;
        const canUseAnyHold: boolean =
          solePeer.dominatorChildIndex < solePeer.dominatorTargetChildIndex ||
          solePeer.dominatorNode.children.length === 2;
        let nestedPull: number = Infinity;
        if (otherUnitHold) {
          nestedPull =
            domRadius / 12 + NESTED_SOLE_PEER_UNIT_HOLD_BASE * width + pAfter;
        }
        if (canUseAnyHold) {
          const anyHoldPull: number =
            SINGLE_LCA_PEER_ANY_HOLD_MAX_PULL * Math.max(width, domRadius) + pAfter;
          if (anyHoldPull < nestedPull) nestedPull = anyHoldPull;
        }
        if (nestedPull < halfSep) return true;
        if (nestedPull < Infinity) {
          const nextAsymSingle: number = Math.max(0, nestedPull - width / 6);
          if (nestedPull >= sMinMax && nextAsymSingle >= asymMax) return false;
          sMinMax = Math.min(sMinMax, nestedPull);
          asymMax = Math.min(asymMax, nextAsymSingle);
          continue;
        }
      }
    } else if (
      pAfter < Infinity &&
      width > 0 &&
      preTargetPeers.length >= 2 &&
      preTargetPeers.every((p) => p.childIndexAtLca >= 0 && p.childIndexAtLca < firstTargetChild)
    ) {
      // Every active leaf in `acc0` contributes positive or negative weight summing to 1,
      // so by the pigeonhole principle at least one pre-target peer retains `>= 1 / N` of
      // `acc0`'s weight. When a single pure-union lead child dominates subsequent prefix
      // children, tighten `alpha` above `1 / N` using the exact `beside` upper bound.
      let alpha: number = 1 / preTargetPeers.length;
      let leadChild: number = firstTargetChild;
      for (let k: number = 0; k < preTargetPeers.length; ++k) {
        const c: number = preTargetPeers[k]!.childIndexAtLca;
        if (c < leadChild) leadChild = c;
      }
      let leadPeer: ILoftPairContext.IPeerLeaf | null = null;
      let leadIdx: number = -1;
      let leadCount: number = 0;
      const rawByPart: Map<ILoftComposition.IPart, number> = new Map();
      for (let k: number = 0; k < preTargetPeers.length; ++k) {
        const peer: ILoftPairContext.IPeerLeaf = preTargetPeers[k]!;
        const idx: number = preTargetIndices[k]!;
        rawByPart.set(peer.part, leafBounds[idx]!);
        if (peer.childIndexAtLca === leadChild) {
          ++leadCount;
          leadPeer = peer;
          leadIdx = idx;
        }
      }
      if (leadCount === 1 && leadPeer !== null && leadPeer.dominatorNode === lca) {
        const leadSigned: number = leafSigned[leadIdx]!;
        const leadRise: number = leadPeer.part.solid.rise;
        let accUpper: number =
          leadSigned + ballR + leadRise + RISE_ROUNDING * (Math.abs(leadSigned) + leadRise);
        const h0Min: number = minHoldInBall(
          leadPeer.part,
          cx,
          cy,
          cz,
          ballR,
          leadSigned,
          sUpper,
          0,
          holdMinimaOf,
        );
        let dominantAlpha: number = 1;
        for (let c: number = leadChild + 1; dominantAlpha > alpha && c < firstTargetChild; ++c) {
          if (!subtreeHasActive(lca.children[c]!, activeSet)) continue;
          const childLower: number = lowerBoundLoftUnionTree(
            lca.children[c]!,
            (leaf) => rawByPart.get(leaf) ?? Infinity,
            true,
          );
          if (childLower > accUpper) {
            const apart: number = childLower - accUpper;
            if (apart < width) {
              const h: number = 1 - apart / width;
              const halfH2: number = 0.5 * h * h;
              const passage: number = h * h * (3 - 2 * h);
              const maxBeside: number = halfH2 + (1 - h0Min) * (passage - halfH2);
              dominantAlpha *= 1 - maxBeside;
              accUpper += apart * maxBeside;
            }
          } else {
            dominantAlpha = 0;
            break;
          }
        }
        if (dominantAlpha > alpha) alpha = dominantAlpha;
      }
      if (alpha >= 0.2) {
        const allPreUnitHold: boolean =
          oneUnitHold &&
          hasUnitHoldInBall(otherPart, cx, cy, cz, ballR, otherSigned, sUpper, holdMinimaOf) &&
          preTargetUnitHolds.every((u) => u);
        let prefixPull: number = preTargetAnyHoldPullRatio(alpha) * width;
        if (allPreUnitHold) {
          let unitPull: number = preTargetUnitHoldPullRatio(alpha) * width;
          if (
            alpha >= 1 &&
            width > 0 &&
            halfSep - pAfter <= unitPull &&
            halfSep - pAfter > 0.25 * width
          ) {
            const knot: number = seatedLowerOne >= 0 ? Math.ceil((seatedLowerOne / width) * 32) : 8;
            const coupledBound: number =
              (knot < SINGLE_LCA_PEER_COUPLED_KNOTS.length
                ? SINGLE_LCA_PEER_COUPLED_KNOTS[knot]!
                : SINGLE_LCA_PEER_MAX_PULL) * width;
            if (coupledBound < unitPull) unitPull = coupledBound;
          }
          if (unitPull < prefixPull) prefixPull = unitPull;
        }
        const totalPull: number = prefixPull + pAfter;
        if (totalPull < halfSep) return true;
        const nextAsymSingle: number = Math.max(0, totalPull - width / 6);
        if (totalPull < sMinMax || nextAsymSingle < asymMax) {
          sMinMax = Math.min(sMinMax, totalPull);
          asymMax = Math.min(asymMax, nextAsymSingle);
          continue;
        }
      }
    }

    let allUnitHold: boolean =
      oneUnitHold &&
      hasUnitHoldInBall(otherPart, cx, cy, cz, ballR, otherSigned, sUpper, holdMinimaOf);
    for (let k: number = 0; allUnitHold && k < preTargetUnitHolds.length; ++k) {
      if (!preTargetUnitHolds[k]!) allUnitHold = false;
    }

    const { extraPull, deltaHalf } = computeAsymBounds(
      context,
      activeSet,
      effectiveMap,
      halfSep,
      prefixFloor,
      allUnitHold,
      lowerAtHalf,
      pAfter,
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
  peerUnitHold: boolean,
): { readonly treeLower: number; readonly peerLower: number } | null {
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

  // Sibling leaves inside `targetChild` only blend with `domTarget` at the union
  // radii strictly inside `targetChild` (not `domNode.radius`), so start at 0.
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
  if (!checkTargetClear(domNode.children[targetChild]!, 0)) return null;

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
      wPeerMin *= peerUnitHold
        ? 1 - (h * h) / 2
        : Math.max(0, 1 - h * h * (3 - 2 * h));
      if (wPeerMin <= 0) return false;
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
  let deltaPeer: number;
  let deltaTree: number;
  if (peerUnitHold) {
    const disc: number = 2 * wNeed;
    deltaPeer = disc >= 1 ? 0 : (1 - Math.sqrt(disc)) * domNode.radius;
    deltaTree = deltaPeer;
  } else {
    deltaPeer = (1 - minHForPassage(wNeed)) * domNode.radius;
    // Over all holds in [0, 1] with no contenders (`wNeed >= 0.5`), exact
    // Step-1 pull is at most `0.25 * R`; `0.15 + 0.85^3 / 6 = 0.25235 >= 0.25`.
    deltaTree = wNeed >= 0.5 ? 0.15 * domNode.radius : deltaPeer;
  }
  const certPeer: number = halfSep - deltaPeer;
  const certTree: number = halfSep - deltaTree;
  return {
    peerLower: certPeer > peerLower ? certPeer : peerLower,
    treeLower: certTree > peerLower ? certTree : peerLower,
  };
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
  allUnitHold: boolean,
  lowerAtHalf: number,
  pAfter: number,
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
    allUnitHold,
  );
  const wOther: number = minLeafWeightToLca(
    pathOther,
    lcaDepth,
    oneChildAtLca,
    activeSet,
    effectiveMap,
    halfSep,
    prefixFloor,
    allUnitHold,
  );
  const wMin: number = Math.min(wOne, wOther);
  if (wMin <= 0) return { extraPull: Infinity, deltaHalf: Infinity };
  const wNeed: number = wMin / (1 + wMin);
  if (!allUnitHold) {
    const uMax: number = 1 - minHForPassage(wNeed);
    const deltaHalf: number = 0.5 * uMax * width;
    // When no sibling lies strictly between `oneChildAtLca` and `otherChildAtLca`
    // (any active prefix before `min(oneChild, otherChild)` is included in `pPre`
    // and post-target children are charged in `pAfter`), the universal blend bound
    // `d_lca >= halfSep - (1-wNeed)*pBig - wNeed*pSmall - (1-2*wNeed)*deltaHalf - R/6 - pAfter`
    // holds over all holds in [0, 1].
    const firstTargetChild: number = Math.min(oneChildAtLca, otherChildAtLca);
    const lastTargetChild: number = Math.max(oneChildAtLca, otherChildAtLca);
    let noBetweenTargetPeers: boolean = pAfter < Infinity;
    for (let i: number = firstTargetChild + 1; noBetweenTargetPeers && i < lastTargetChild; ++i) {
      if (subtreeHasActive(lca.children[i]!, activeSet))
        noBetweenTargetPeers = false;
    }
    if (noBetweenTargetPeers) {
      const pPreRaw: number = prefixUnionPull(
        lca,
        firstTargetChild,
        -1,
        activeSet,
        effectiveMap,
        halfSep,
        prefixFloor,
      );
      const pPre: number = pPreRaw > 0 ? pPreRaw : 0;
      const childOneLower: number = lowerBoundLoftUnionTree(
        lca.children[oneChildAtLca]!,
        (leaf) => (activeSet.has(leaf) ? effectiveMap.get(leaf)! : Infinity),
        true,
        prefixFloor,
      );
      const childOtherLower: number = lowerBoundLoftUnionTree(
        lca.children[otherChildAtLca]!,
        (leaf) => (activeSet.has(leaf) ? effectiveMap.get(leaf)! : Infinity),
        true,
        prefixFloor,
      );
      const pFirstChild: number = Math.max(
        0,
        halfSep - (oneChildAtLca === firstTargetChild ? childOneLower : childOtherLower),
      );
      const pSecondChild: number = Math.max(
        0,
        halfSep - (oneChildAtLca === firstTargetChild ? childOtherLower : childOneLower),
      );
      // Fold `pPre` with `firstTargetChild` conservatively: combined pull before `secondTargetChild`
      // is at most `pPre + pFirstChild + (pPre > 0 ? width / 6 : 0)`.
      const pFirstTotal: number = pPre > 0
        ? pPre + pFirstChild + width / 6
        : pFirstChild;
      const pBig: number = pFirstTotal >= pSecondChild ? pFirstTotal : pSecondChild;
      const pSmall: number = pFirstTotal >= pSecondChild ? pSecondChild : pFirstTotal;
      const directFloor: number =
        halfSep -
        (1 - wNeed) * pBig -
        wNeed * pSmall -
        (1 - 2 * wNeed) * deltaHalf -
        width / 6 -
        pAfter;
      if (directFloor > 0 && lowerAtHalf > -Infinity)
        return { extraPull: Math.max(0, lowerAtHalf - directFloor), deltaHalf };
    }
    return { extraPull: deltaHalf, deltaHalf };
  }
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
  allUnitHold: boolean,
): number {
  let w: number = 1;
  for (let d: number = path.length - 1; d > lcaDepth; --d) {
    const { node, childIndex } = path[d]!;
    if (!allUnitHold) {
      let activeSiblings: number = 0;
      for (let j: number = 0; j < node.children.length; ++j) {
        if (j === childIndex) continue;
        if (subtreeHasActive(node.children[j]!, activeSet)) ++activeSiblings;
      }
      if (activeSiblings === 0) continue;
      // In a 2-child union strictly below LCA where the single sibling is a
      // single leaf peer, a co-winner retains weight >= 0.5 regardless of holds.
      if (
        node.children.length === 2 &&
        node.children[1 - childIndex]!.type === "part"
      ) {
        w *= 0.5;
        continue;
      }
      return 0;
    }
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
  if (!allUnitHold) {
    // Children strictly after `max(ownChild, otherChildAtLca)` scale both targets
    // identically and never alter `w_one / w_other`.
    const limitChild: number = ownChild < otherChildAtLca ? otherChildAtLca : ownChild;
    for (let j: number = 0; j < limitChild; ++j) {
      if (j === ownChild || j === otherChildAtLca) continue;
      if (!subtreeHasActive(lcaNode.children[j]!, activeSet)) continue;
      const subLower: number = lowerBoundLoftUnionTree(
        lcaNode.children[j]!,
        (leaf) => (activeSet.has(leaf) ? effectiveMap.get(leaf)! : Infinity),
        true,
        prefixFloor,
      );
      if (subLower <= halfSep) {
        if (j < ownChild && j < otherChildAtLca) {
          // A co-winner retains at least as much weight as any single preceding sibling.
          w *= 0.5;
          continue;
        }
        return 0;
      }
      const apart: number = subLower - halfSep;
      if (lcaNode.radius > 0 && apart < lcaNode.radius) {
        const h: number = 1 - apart / lcaNode.radius;
        w *= Math.max(0, 1 - h * h * (3 - 2 * h));
      }
    }
    return w;
  }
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
): { readonly distance: number; readonly signed: number; readonly lower: number; readonly upper: number } | null {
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
    signed,
    lower: signed - margin,
    upper: signed + margin,
  };
}

/**
 * Lower bound on `part.hold(m)` over every `m` in `B((cx, cy, cz), ballR)` using
 * the triangle-inequality projection radius `min(|signed(c)| + ballR, maxDistAtM) + ballR`.
 */
function countActiveLeaves(
  node: ILoftComposition,
  activeSet: ReadonlySet<ILoftComposition.IPart>,
): number {
  if (node.type === "part") return activeSet.has(node) ? 1 : 0;
  let total: number = 0;
  for (let i: number = 0; i < node.children.length; ++i)
    total += countActiveLeaves(node.children[i]!, activeSet);
  return total;
}

function minHoldInBall(
  part: ILoftComposition.IPart,
  cx: number,
  cy: number,
  cz: number,
  ballR: number,
  knownSigned: number,
  maxDistAtM: number | undefined,
  cutoff: number = 0,
  holdMinimaOf?: (part: ILoftComposition.IPart) => Float64Array | null,
): number {
  if (part.holds === undefined) return 1;
  const local = enterLoftFrame(part.frame, cx, cy, cz);
  const surfAtM: number =
    maxDistAtM !== undefined
      ? Math.min(Math.abs(knownSigned) + ballR, maxDistAtM)
      : Math.abs(knownSigned) + ballR;
  const queryR: number = (surfAtM + ballR) * (1 + DISTANCE_EPS) + DISTANCE_EPS;
  const prepared: Float64Array | null | undefined = holdMinimaOf?.(part);
  return lowerBoundLoftHold(part, part.holds, local[0], local[1], local[2], queryR, cutoff, prepared);
}

/**
 * Certify `part.hold(m) === 1` for every `m` in `B((cx, cy, cz), ballR)`.
 */
function hasUnitHoldInBall(
  part: ILoftComposition.IPart,
  cx: number,
  cy: number,
  cz: number,
  ballR: number,
  knownSigned: number,
  maxDistAtM: number | undefined,
  holdMinimaOf?: (part: ILoftComposition.IPart) => Float64Array | null,
): boolean {
  return minHoldInBall(part, cx, cy, cz, ballR, knownSigned, maxDistAtM, 1, holdMinimaOf) >= 1;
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
