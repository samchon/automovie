import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { LOFT_ROOM } from "../loft-solid/LOFT_ROOM";
import { leaveLoftFrame } from "../loft-solid/leaveLoftFrame";
import type { ILoftPairContext } from "./ILoftPairContext";
import type { ILoftTreeIndex } from "./ILoftTreeIndex";
import { lowerBoundLoftUnionTree } from "./lowerBoundLoftUnionTree";
import { prepareLoftHoldMinima } from "./prepareLoftHoldMinima";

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
  holdMinimaOf?: (part: ILoftComposition.IPart) => Float64Array | null,
): ILoftPairContext {
  const partOne: ILoftComposition.IPart = treeIndex.parts[one]!;
  const partOther: ILoftComposition.IPart = treeIndex.parts[other]!;
  const partCount: number = treeIndex.parts.length;
  const minCell: number = Math.min(partOne.solid.detail, partOther.solid.detail);
  const pairGap: number = 2 * LOFT_ROOM * minCell;

  const pathOne: ILoftPairContext.IPathStep[] = [];
  const pathOther: ILoftPairContext.IPathStep[] = [];
  let leafIndex: number = 0;

  function locate(
    node: ILoftComposition,
    stack: ILoftPairContext.IPathStep[],
  ): void {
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

  const lcaStep: ILoftPairContext.IPathStep = pathOther[lcaDepth]!;
  const lca: ILoftComposition.IBlend = lcaStep.node;
  const oneChildAtLca: number = pathOne[lcaDepth]!.childIndex;
  const otherChildAtLca: number = lcaStep.childIndex;
  const firstChildAtLca: number = Math.min(oneChildAtLca, otherChildAtLca);
  const firstTarget: ILoftComposition.IPart =
    oneChildAtLca <= otherChildAtLca ? partOne : partOther;
  const pureUnionPath: boolean =
    lca.type === "union" &&
    pathOne.every(({ node }) => node.type === "union") &&
    pathOther.every(({ node }) => node.type === "union");

  // Direct leaf siblings strictly below LCA in union ancestors can screen `other`
  // out with exact zero weight before `other` ever reaches LCA.
  const otherAncestors: ILoftPairContext.IAncestorScreen[] = [];
  for (let d: number = pathOther.length - 1; d > lcaDepth; --d) {
    const { node, childIndex } = pathOther[d]!;
    if (node.type !== "union") continue;
    const screeners: ILoftPairContext.IPeerPart[] = [];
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

  // Map each union node on `pathOne` and `pathOther` from `lcaDepth` downward
  // to the target leaf and child index that a sibling inside that node can dominate.
  const domByNode: Map<
    ILoftComposition.IBlend,
    { readonly target: ILoftComposition.IPart; readonly targetChild: number }
  > = new Map();
  if (pureUnionPath) {
    domByNode.set(lca, { target: firstTarget, targetChild: firstChildAtLca });
    for (let d: number = lcaDepth + 1; d < pathOne.length; ++d)
      domByNode.set(pathOne[d]!.node, { target: partOne, targetChild: pathOne[d]!.childIndex });
    for (let d: number = lcaDepth + 1; d < pathOther.length; ++d)
      domByNode.set(pathOther[d]!.node, { target: partOther, targetChild: pathOther[d]!.childIndex });
  }

  // Collect every peer leaf in the composition tree with its exact ancestry
  // relative to `lca` and below-LCA union ancestors so Rule 3 evaluates the true
  // nested tree lower bound and algebraic weight dominance without unproved clamps.
  const peerLeaves: ILoftPairContext.IPeerLeaf[] = [];
  function collectPeerLeaves(
    node: ILoftComposition,
    maxRadius: number,
    childAtLca: number,
    underLca: boolean,
    sawDifference: boolean,
    domNode: ILoftComposition.IBlend | null,
    domTarget: ILoftComposition.IPart | null,
    domChild: number,
    domTargetChild: number,
  ): void {
    if (node.type === "part") {
      if (node === partOne || node === partOther) return;
      const wrapped: ILoftPairContext.IPeerPart = wrapPeer(node);
      const canDominate: boolean =
        pureUnionPath &&
        !sawDifference &&
        domNode !== null &&
        domTarget !== null &&
        domChild !== domTargetChild &&
        (domChild < domTargetChild || (domNode !== lca && domNode.children.length === 2));
      peerLeaves.push({
        part: node,
        box: wrapped.box,
        maxJoinRadius: maxRadius,
        childIndexAtLca: underLca ? childAtLca : -1,
        dominatorNode: canDominate ? domNode : null,
        dominatorTarget: canDominate ? domTarget : null,
        dominatorChildIndex: domNode !== null ? domChild : -1,
        dominatorTargetChildIndex: domNode !== null ? domTargetChild : -1,
        inDifference: sawDifference,
      });
      return;
    }
    const nextDiff: boolean = sawDifference || node.type === "difference";
    const nextMax: number = Math.max(maxRadius, node.radius);
    const atLca: boolean = node === lca;
    const domEntry = domByNode.get(node);
    for (let i: number = 0; i < node.children.length; ++i) {
      const nextDomNode: ILoftComposition.IBlend | null =
        domEntry !== undefined ? node : domNode;
      const nextDomTarget: ILoftComposition.IPart | null =
        domEntry !== undefined ? domEntry.target : domTarget;
      const nextDomChild: number = domEntry !== undefined ? i : domChild;
      const nextDomTargetChild: number =
        domEntry !== undefined ? domEntry.targetChild : domTargetChild;
      collectPeerLeaves(
        node.children[i]!,
        nextMax,
        atLca ? i : childAtLca,
        underLca || atLca,
        nextDiff,
        nextDomNode,
        nextDomTarget,
        nextDomChild,
        nextDomTargetChild,
      );
    }
  }
  collectPeerLeaves(tree, lca.radius, -1, false, false, null, null, -1, -1);

  // Retain already-joined union peers for Rule 4 dominance on seam-adjacent faces.
  const joinedDominators: ILoftPairContext.IPeerPart[] = [];
  const addDominators = (subtree: ILoftComposition): void => {
    const parts: ILoftPairContext.IPeerPart[] = [];
    collectParts(subtree, parts);
    for (let i: number = 0; i < parts.length; ++i) {
      const peer: ILoftPairContext.IPeerPart = parts[i]!;
      const idx: number | undefined = partIndices.get(peer.part);
      if (
        idx !== undefined &&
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
      if (i !== childIndex) addDominators(node.children[i]!);
  }
  if (lca.type === "union") {
    for (let i: number = 0; i < lca.children.length; ++i)
      if (i !== oneChildAtLca && i !== otherChildAtLca)
        addDominators(lca.children[i]!);
  }
  for (let d: number = lcaDepth - 1; d >= 0; --d) {
    const { node, childIndex } = pathOther[d]!;
    if (node.type !== "union") continue;
    for (let i: number = 0; i < node.children.length; ++i)
      if (i !== childIndex) addDominators(node.children[i]!);
  }

  const maxUnionPull: number = pureUnionPath
    ? Math.max(
        lca.radius / 6,
        -lowerBoundLoftUnionTree(tree, () => 0, false),
      )
    : Infinity;

  const localHoldMinima = (): ((part: ILoftComposition.IPart) => Float64Array | null) => {
    const entries: (Float64Array | null | undefined)[] = new Array<undefined>(partCount);
    return (part: ILoftComposition.IPart): Float64Array | null => {
      const idx: number | undefined = partIndices.get(part);
      if (idx === undefined) return prepareLoftHoldMinima(part.solid, part.holds);
      const saved: Float64Array | null | undefined = entries[idx];
      if (saved !== undefined) return saved;
      const computed: Float64Array | null = prepareLoftHoldMinima(part.solid, part.holds);
      entries[idx] = computed;
      return computed;
    };
  };

  return {
    lcaType: lca.type,
    pureUnionPath,
    width: lca.radius,
    minCell,
    pairGap,
    onePart: partOne,
    otherPart: partOther,
    firstTarget,
    firstChildAtLca,
    oneChildAtLca,
    otherChildAtLca,
    lca,
    pathOne,
    pathOther,
    otherAncestors,
    peerLeaves,
    joinedDominators,
    maxUnionPull,
    holdMinimaOf: holdMinimaOf ?? localHoldMinima(),
  };
}

function collectParts(
  node: ILoftComposition,
  out: ILoftPairContext.IPeerPart[],
): void {
  if (node.type === "part") {
    out.push(wrapPeer(node));
    return;
  }
  for (let i: number = 0; i < node.children.length; ++i)
    collectParts(node.children[i]!, out);
}

function wrapPeer(part: ILoftComposition.IPart): ILoftPairContext.IPeerPart {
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
