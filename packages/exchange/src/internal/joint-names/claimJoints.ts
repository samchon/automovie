import type { IAutoMovieJointRig } from "../../motion/IAutoMovieJointRig";

/**
 * Reads which nodes name which joints of a rig under the convention that
 * describes the hierarchy best.
 *
 * A convention scores one point per distinct joint it places below its nearest
 * present rig ancestor, or at a true root when no rig ancestor is present. The
 * main joints are scored among themselves, so a misplaced other joint never
 * costs them a point. The higher main score wins, then the higher score over
 * every joint. Of conventions that fit equally well, each node keeps the joint
 * on which those that read it agree. Every node that claims a joint is listed
 * in node order.
 *
 * Rig topology is pre-indexed once per call and both node and rig ancestor
 * walks run iteratively with explicit cycle refusal (neither node cycles nor
 * rig cycles ever score as valid roots), bounding total work to O(M * (N + J))
 * across M conventions, N nodes and J joints.
 *
 * @param names Each node's name, or null for a node that cannot be a joint.
 * @param parents Each node's parent index, an acyclic forest.
 */
export function claimJoints<Joint extends string>(
  names: readonly (string | null)[],
  parents: readonly (number | undefined)[],
  rig: IAutoMovieJointRig<Joint>,
): Map<Joint, number[]> {
  const nodeCount: number = names.length;
  const jointList: Joint[] = Object.keys(rig.parents) as Joint[];
  const jointCount: number = jointList.length;
  if (nodeCount === 0 || jointCount === 0 || rig.namings.length === 0)
    return new Map();

  const jointToIndex: Map<Joint, number> = new Map();
  for (let j: number = 0; j < jointCount; ++j)
    jointToIndex.set(jointList[j]!, j);

  const rigParent: Int32Array = new Int32Array(jointCount);
  const isMain: Uint8Array = new Uint8Array(jointCount);
  for (let j: number = 0; j < jointCount; ++j) {
    const joint: Joint = jointList[j]!;
    const parent: Joint | null = rig.parents[joint];
    rigParent[j] =
      parent === null ? -1 : (jointToIndex.get(parent) ?? -1);
    if (rig.main.has(joint)) isMain[j] = 1;
  }

  const canonical: (string | null)[] = new Array<string | null>(nodeCount);
  for (let i: number = 0; i < nodeCount; ++i) {
    const name: string | null = names[i]!;
    canonical[i] =
      name === null || rig.canonicalize === undefined
        ? name
        : rig.canonicalize(name);
  }

  const readingIdx: Int32Array = new Int32Array(nodeCount);
  const mainReadingIdx: Int32Array = new Int32Array(nodeCount);
  const presentJoint: Uint8Array = new Uint8Array(jointCount);
  const countedJoint: Uint8Array = new Uint8Array(jointCount);
  const nearestNode: Int32Array = new Int32Array(nodeCount);
  const nearestRig: Int32Array = new Int32Array(jointCount);
  const nodeTrail: number[] = [];
  const rigTrail: number[] = [];

  function resolveNodeAncestor(
    start: number,
    activeReading: Int32Array,
  ): number {
    const cached: number = nearestNode[start]!;
    if (cached !== -2) return cached;
    nodeTrail.length = 0;
    let cur: number = start;
    let resolved: number = -1;
    while (true) {
      nearestNode[cur] = -4;
      nodeTrail.push(cur);
      const parent: number | undefined = parents[cur];
      if (parent === undefined || parent < 0 || parent >= nodeCount) {
        resolved = -1;
        break;
      }
      const state: number = nearestNode[parent]!;
      if (state === -4) {
        resolved = -3;
        break;
      }
      if (activeReading[parent]! >= 0) {
        resolved = parent;
        break;
      }
      if (state !== -2) {
        resolved = state;
        break;
      }
      cur = parent;
    }
    for (let k: number = 0; k < nodeTrail.length; ++k)
      nearestNode[nodeTrail[k]!] = resolved;
    nodeTrail.length = 0;
    return resolved;
  }

  function resolveRigAncestor(start: number): number {
    const cached: number = nearestRig[start]!;
    if (cached !== -2) return cached;
    rigTrail.length = 0;
    let cur: number = start;
    let resolved: number = -1;
    while (true) {
      nearestRig[cur] = -4;
      rigTrail.push(cur);
      const parent: number = rigParent[cur]!;
      if (parent === -1) {
        resolved = -1;
        break;
      }
      const state: number = nearestRig[parent]!;
      if (state === -4) {
        resolved = -3;
        break;
      }
      if (presentJoint[parent] === 1) {
        resolved = parent;
        break;
      }
      if (state !== -2) {
        resolved = state;
        break;
      }
      cur = parent;
    }
    for (let k: number = 0; k < rigTrail.length; ++k)
      nearestRig[rigTrail[k]!] = resolved;
    rigTrail.length = 0;
    return resolved;
  }

  /**
   * Count distinct joints placed under their nearest present rig ancestor,
   * rejecting both node cycles and rig cycles (`-3`).
   */
  function countPlaced(activeReading: Int32Array): number {
    presentJoint.fill(0);
    countedJoint.fill(0);
    for (let node: number = 0; node < nodeCount; ++node) {
      const j: number = activeReading[node]!;
      if (j >= 0) presentJoint[j] = 1;
    }
    nearestNode.fill(-2);
    nearestRig.fill(-2);
    let count: number = 0;
    for (let node: number = 0; node < nodeCount; ++node) {
      const j: number = activeReading[node]!;
      if (j < 0 || countedJoint[j] === 1) continue;
      const expected: number = resolveRigAncestor(j);
      if (expected === -3) continue;
      const ancestor: number = resolveNodeAncestor(node, activeReading);
      if (ancestor === -3) continue;
      if (
        expected === -1 ||
        (ancestor >= 0 && activeReading[ancestor] === expected)
      ) {
        countedJoint[j] = 1;
        ++count;
      }
    }
    return count;
  }

  let best: Int32Array[] = [];
  let bestMain: number = 0;
  let bestAll: number = 0;
  const requiredMainCount: number = rig.main.size;

  for (const naming of rig.namings) {
    let presentMainCount: number = 0;
    if (naming.complete === true) presentJoint.fill(0);
    for (let node: number = 0; node < nodeCount; ++node) {
      const name: string | null = names[node]!;
      const joint: Joint | undefined =
        name === null ? undefined : naming.jointOf(name, canonical[node]!);
      const idx: number =
        joint === undefined ? -1 : (jointToIndex.get(joint) ?? -1);
      readingIdx[node] = idx;
      if (idx >= 0 && isMain[idx] === 1) {
        mainReadingIdx[node] = idx;
        if (naming.complete === true && presentJoint[idx] === 0) {
          presentJoint[idx] = 1;
          ++presentMainCount;
        }
      } else {
        mainReadingIdx[node] = -1;
      }
    }
    if (naming.complete === true && presentMainCount < requiredMainCount)
      continue;
    const mainScore: number = countPlaced(mainReadingIdx);
    if (mainScore < bestMain) continue;
    const allScore: number = countPlaced(readingIdx);
    if (allScore === 0 || (mainScore === bestMain && allScore < bestAll))
      continue;
    if (mainScore > bestMain || allScore > bestAll) best = [];
    best.push(new Int32Array(readingIdx));
    bestMain = mainScore;
    bestAll = allScore;
  }

  const claims: Map<Joint, number[]> = new Map();
  if (best.length === 0) return claims;
  for (let node: number = 0; node < nodeCount; ++node) {
    let agreed: number = -1;
    let conflicted: boolean = false;
    for (let b: number = 0; b < best.length; ++b) {
      const idx: number = best[b]![node]!;
      if (idx < 0) continue;
      if (agreed === -1) agreed = idx;
      else if (agreed !== idx) {
        conflicted = true;
        break;
      }
    }
    if (agreed < 0 || conflicted) continue;
    const joint: Joint = jointList[agreed]!;
    const nodes: number[] | undefined = claims.get(joint);
    if (nodes === undefined) claims.set(joint, [node]);
    else nodes.push(node);
  }
  return claims;
}
