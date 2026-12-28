import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSolid } from "../loft-solid/ILoftSolid";
import type { ILoftSolidReading } from "../loft-solid/ILoftSolidReading";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import { enterLoftFrame } from "../loft-solid/enterLoftFrame";
import { leaveLoftFrame } from "../loft-solid/leaveLoftFrame";
import { readLoftComposition } from "../loft-solid/readLoftComposition";
import { readLoftSolid } from "../loft-solid/readLoftSolid";
import type { ILoftTreeIndex } from "./ILoftTreeIndex";

type Vector = readonly [number, number, number];

interface IWorldBox {
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
}

interface IPeerPart {
  readonly part: ILoftComposition.IPart;
  readonly box: IWorldBox;
}

interface IUnionPeerGroup {
  readonly radius: number;
  readonly parts: readonly IPeerPart[];
}

interface IAncestorScreen {
  readonly radius: number;
  readonly screeners: readonly IPeerPart[];
}

export interface ILoftPairContext {
  readonly lcaType: "union" | "difference";
  readonly width: number;
  readonly minCell: number;
  readonly pairGap: number;
  readonly otherAncestors: readonly IAncestorScreen[];
  readonly unionPeers: readonly IUnionPeerGroup[];
  readonly joinedDominators: readonly IPeerPart[];
  readonly maxPeerPull: number;
}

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
 * Prepare pair-specific composition ancestry once a candidate pair has a face
 * within the broad guard. Distant pairs never pay this cost.
 */
export function prepareLoftPairContext(
  tree: ILoftComposition,
  treeIndex: ILoftTreeIndex,
  one: number,
  other: number,
  joined: ReadonlySet<number>,
): ILoftPairContext {
  const partOne: ILoftComposition.IPart = treeIndex.parts[one]!;
  const partOther: ILoftComposition.IPart = treeIndex.parts[other]!;
  const partCount: number = treeIndex.parts.length;
  const minCell: number = Math.min(partOne.solid.detail, partOther.solid.detail);
  const pairGap: number = 2 * LOFT_ROOM * minCell;

  const pathOne: IPathStep[] = [];
  const pathOther: IPathStep[] = [];
  let leafIndex: number = 0;

  function locate(node: ILoftComposition, stack: IPathStep[]): void {
    if (node.type === "part") {
      if (leafIndex === one) pathOne.push(...stack);
      if (leafIndex === other) pathOther.push(...stack);
      ++leafIndex;
      return;
    }
    for (let i: number = 0; i < node.children.length; ++i) {
      stack.push({ node, childIndex: i });
      locate(node.children[i]!, stack);
      stack.pop();
    }
  }
  locate(tree, []);

  let lcaDepth: number = 0;
  while (
    lcaDepth < pathOne.length &&
    lcaDepth < pathOther.length &&
    pathOne[lcaDepth]!.node === pathOther[lcaDepth]!.node &&
    pathOne[lcaDepth]!.childIndex === pathOther[lcaDepth]!.childIndex
  )
    ++lcaDepth;

  const lcaStep: IPathStep = pathOther[lcaDepth]!;
  const lca: ILoftComposition.IBlend = lcaStep.node;
  const oneChildAtLca: number = pathOne[lcaDepth]!.childIndex;
  const otherChildAtLca: number = lcaStep.childIndex;

  // Direct leaf siblings strictly below LCA in union ancestors can screen `other`
  // out with exact zero weight before `other` ever reaches LCA.
  const otherAncestors: IAncestorScreen[] = [];
  for (let d: number = pathOther.length - 1; d > lcaDepth; --d) {
    const { node, childIndex } = pathOther[d]!;
    if (node.type !== "union") continue;
    const screeners: IPeerPart[] = [];
    const allowAfter: boolean = node.children.length === 2;
    for (let i: number = 0; i < node.children.length; ++i) {
      if (i === childIndex) continue;
      if (!allowAfter && i > childIndex) continue;
      const sibling: ILoftComposition = node.children[i]!;
      if (sibling.type === "part") screeners.push(wrapPeer(sibling));
    }
    if (screeners.length) otherAncestors.push({ radius: node.radius, screeners });
  }

  // Map each part occurrence back to its leaf index for joined-dominator lookup.
  const partIndices: Map<ILoftComposition.IPart, number> = new Map();
  for (let i: number = 0; i < partCount; ++i)
    partIndices.set(treeIndex.parts[i]!, i);

  // Other union children below, at, or above LCA can add pull on the bisector of
  // `one` and `other`. Collect them once so Rule 3 proves no N-part bridge forms,
  // and retain already-joined union peers for Rule 4 dominance on seam-adjacent faces.
  const unionPeers: IUnionPeerGroup[] = [];
  const joinedDominators: IPeerPart[] = [];
  const addPeerGroup = (radius: number, subtree: ILoftComposition, allowDominator: boolean): void => {
    const parts: IPeerPart[] = [];
    collectParts(subtree, parts);
    if (!parts.length) return;
    unionPeers.push({ radius, parts });
    if (!allowDominator) return;
    for (let i: number = 0; i < parts.length; ++i) {
      const peer: IPeerPart = parts[i]!;
      const idx: number | undefined = partIndices.get(peer.part);
      if (
        idx !== undefined &&
        peer.part.holds === undefined &&
        joined.has(Math.min(one, idx) * partCount + Math.max(one, idx)) &&
        treeIndex.side(idx, one) === 1 &&
        treeIndex.side(one, idx) === 1 &&
        treeIndex.side(idx, other) === 1 &&
        treeIndex.side(other, idx) === 1
      )
        joinedDominators.push(peer);
    }
  };
  for (let d: number = pathOne.length - 1; d > lcaDepth; --d) {
    const { node, childIndex } = pathOne[d]!;
    if (node.type !== "union") continue;
    for (let i: number = 0; i < node.children.length; ++i)
      if (i !== childIndex) addPeerGroup(node.radius, node.children[i]!, true);
  }
  for (let d: number = pathOther.length - 1; d > lcaDepth; --d) {
    const { node, childIndex } = pathOther[d]!;
    if (node.type !== "union") continue;
    for (let i: number = 0; i < node.children.length; ++i)
      if (i !== childIndex) addPeerGroup(node.radius, node.children[i]!, false);
  }
  if (lca.type === "union") {
    for (let i: number = 0; i < lca.children.length; ++i)
      if (i !== oneChildAtLca && i !== otherChildAtLca)
        addPeerGroup(lca.radius, lca.children[i]!, true);
  }
  for (let d: number = lcaDepth - 1; d >= 0; --d) {
    const { node, childIndex } = pathOther[d]!;
    if (node.type !== "union") continue;
    for (let i: number = 0; i < node.children.length; ++i)
      if (i !== childIndex) addPeerGroup(node.radius, node.children[i]!, true);
  }
  const maxPeerPull: number = maxUnionFoldPull(
    lca.radius,
    unionPeers.map(({ radius }) => radius),
  );

  return {
    lcaType: lca.type,
    width: lca.radius,
    minCell,
    pairGap,
    otherAncestors,
    unionPeers,
    joinedDominators,
    maxPeerPull,
  };
}

/**
 * Certify that a carried face of `partOne` cannot introduce an added join with
 * `partOther` in the target composition.
 *
 * Returns `true` only when every sub-triangle of the face is mathematically
 * proven separated by one of:
 * 1. Exact no-interaction bound (`apart >= width` and `sum >= pairGap`),
 * 2. Exact ancestor screening (`other` eliminated with zero weight below LCA),
 * 3. Certified bisector separation for previously-near uncrossed union pairs
 *    (`D_sep >= pairGap` and `D_sep / 2 > width / 6 + activePeerPull`), or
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
    width,
    minCell,
    pairGap,
    otherAncestors,
    unionPeers,
    joinedDominators,
    maxPeerPull,
  } = context;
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

      // Rule 3: certified bisector separation for previously-near uncrossed union pairs.
      // When `lowerOne > 0` (e.g. a carried face on an adjacent palm/trunk fillet), require
      // `c` to be seated on `tree` and `lowerOther > upperOne` so `dSep` does not subtract
      // positive fillet lift `upperOne` while still failing closed for unseated faces.
      if (allowNoBridge && lowerOther > upperOne) {
        const seatedFillet: boolean = lowerOne > 0 && isSeatedUnionPoint(tree, cx, cy, cz, minCell, width, rPad, lowerOther);
        const filletPad: number = seatedFillet ? Math.max(0, -lowerSurf) : Math.max(-lowerSurf, upperSurf);
        const dSep: number = lowerOther - filletPad;
        if (
          dSep >= pairGap &&
          dSep > width / 3 &&
          isBisectorClearOfPeers(
            unionPeers,
            maxPeerPull,
            width,
            cx,
            cy,
            cz,
            rPad + filletPad,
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
        allowNoBridge,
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
  ancestors: readonly IAncestorScreen[],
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
  dominators: readonly IPeerPart[],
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
  ancestors: readonly IAncestorScreen[],
  dominators: readonly IPeerPart[],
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
  // Rule 1 or seated union Rule 1.
  if (checkNoInteraction(lcaType, width, pairGap, dOther, lowSurf, highSurf))
    return true;
  if (lcaType === "union" && dOne > 0 && dOther - dOne >= width && dOther + dOne >= pairGap)
    return true;
  // Rule 2: ancestor screening at point `c`.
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
  // Rule 3: bisector separation at point `c` (including seated fillet `dOne > 0`).
  if (allowNoBridge && dOther > dOne) {
    const dSep: number = dOne > 0 ? dOther : dOther + dOne;
    if (dSep >= pairGap && dSep > width / 3) return true;
  }
  // Rule 4: already-joined union peer dominance at point `c`.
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
  unionPeers: readonly IUnionPeerGroup[],
  maxPeerPull: number,
  width: number,
  cx: number,
  cy: number,
  cz: number,
  centerOffset: number,
  dSep: number,
): boolean {
  const halfSep: number = dSep / 2;
  if (halfSep <= width / 6) return false;
  if (unionPeers.length === 0 || maxPeerPull < halfSep) return true;

  // Monotone fixed-point contraction on upper bound `sMax` of any hypothetical
  // co-winner bisector zero-crossing `d_one(m) = d_other(m) = s`.
  // Any peer with `d_peer(m) < s` strictly dominates both `one` and `other`
  // (`weight >= 0.5 > max(w_one, w_other)`), so only peers with `d_peer(m) >= s`
  // can contribute to a `one`/`other` crossing, and for those `d_peer(m) + s >= D_sep >= pairGap >= peerGap`.
  let sMax: number = maxPeerPull;
  const signedCache: Map<ILoftComposition.IPart, number | null> = new Map();
  const readSigned = (peer: IPeerPart, needed: number): number | null => {
    const cached = signedCache.get(peer.part);
    if (cached !== undefined) return cached;
    // Broad AABB lower bound skips distant peers with zero BVH reads.
    const boxDist: number = pointBoxDistance(peer.box, cx, cy, cz);
    const rise: number = peer.part.solid.rise;
    if (boxDist - rise >= needed) return boxDist;
    const local = enterLoftFrame(peer.part.frame, cx, cy, cz);
    const reading = readLoftSolid(peer.part, local[0], local[1], local[2], Infinity);
    const signed: number | null = reading && reading.distance > -Infinity && reading.distance < Infinity
      ? reading.distance + riseOfReading(peer.part.solid, reading)
      : null;
    signedCache.set(peer.part, signed);
    return signed;
  };

  for (let iter: number = 0; iter <= unionPeers.length; ++iter) {
    const ballR: number = centerOffset + sMax;
    const activeRadii: number[] = [];
    for (let g: number = 0; g < unionPeers.length; ++g) {
      const group: IUnionPeerGroup = unionPeers[g]!;
      let active: boolean = false;
      for (let p: number = 0; p < group.parts.length; ++p) {
        const peer: IPeerPart = group.parts[p]!;
        const blendNeed: number = ballR + sMax + group.radius;
        const signed: number | null = readSigned(peer, blendNeed);
        if (signed === null) return false;
        const rise: number = peer.part.solid.rise;
        const minAtBisector: number = signed - ballR - rise - RISE_ROUNDING * (Math.abs(signed) + rise);
        if (minAtBisector < sMax + group.radius) {
          active = true;
          break;
        }
      }
      if (active) activeRadii.push(group.radius);
    }
    const nextMax: number = maxUnionFoldPull(width, activeRadii);
    if (nextMax < halfSep) return true;
    if (nextMax >= sMax) return false;
    sMax = nextMax;
  }
  return false;
}

/**
 * Exact upper bound on the cumulative smooth-union pull below `s` across any
 * folding order of `one`, `other`, and active peer groups when every operand
 * has distance `>= s`. Sorting radii ascending maximizes the recurrence
 * `D_j = D_{j-1} + max(0, 1 - D_{j-1} / R_j)^3 * R_j / 6`.
 */
function maxUnionFoldPull(pairRadius: number, peerRadii: readonly number[]): number {
  if (peerRadii.length === 0) return pairRadius / 6;
  const radii: number[] = [pairRadius, ...peerRadii].sort((a, b) => a - b);
  let pull: number = 0;
  for (let i: number = 0; i < radii.length; ++i) {
    const r: number = radii[i]!;
    if (r <= pull) continue;
    const h: number = 1 - pull / r;
    pull += (h * h * h * r) / 6;
  }
  return pull;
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

interface IPathStep {
  readonly node: ILoftComposition.IBlend;
  readonly childIndex: number;
}

function collectParts(node: ILoftComposition, out: IPeerPart[]): void {
  if (node.type === "part") {
    out.push(wrapPeer(node));
    return;
  }
  for (let i: number = 0; i < node.children.length; ++i)
    collectParts(node.children[i]!, out);
}

function wrapPeer(part: ILoftComposition.IPart): IPeerPart {
  const b: Float64Array = part.solid.bounds;
  if (!part.frame) {
    return {
      part,
      box: {
        minX: b[0]!, minY: b[1]!, minZ: b[2]!,
        maxX: b[3]!, maxY: b[4]!, maxZ: b[5]!,
      },
    };
  }
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const i of [0, 3])
    for (const j of [1, 4])
      for (const k of [2, 5]) {
        const [wx, wy, wz] = leaveLoftFrame(part.frame, b[i]!, b[j]!, b[k]!);
        if (wx < minX) minX = wx;
        if (wy < minY) minY = wy;
        if (wz < minZ) minZ = wz;
        if (wx > maxX) maxX = wx;
        if (wy > maxY) maxY = wy;
        if (wz > maxZ) maxZ = wz;
      }
  return { part, box: { minX, minY, minZ, maxX, maxY, maxZ } };
}

function pointBoxDistance(box: IWorldBox, x: number, y: number, z: number): number {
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
