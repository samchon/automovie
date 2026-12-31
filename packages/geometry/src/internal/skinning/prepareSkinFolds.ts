import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { ISkinFoldTopology } from "./ISkinFoldTopology";
import { foldBell } from "./foldBell";
import { pickWorkingFold } from "./pickWorkingFold";
import type { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareSkinBlend } from "./prepareSkinBlend";
import { prepareSkinFoldGains } from "./prepareSkinFoldGains";
import { restoreSkinOffset } from "./restoreSkinOffset";
import { skinFoldIndices } from "./skinFoldIndices";

/**
 * Prepare the fairing of a skin's folds as rest displacements.
 *
 * A fold's share is the product of one bell per axis, whole up to the
 * plateau of its radius. Each pass is a Jacobi step of the umbrella operator on the mesh
 * joined at physical points, so a texture seam stays closed. A place inside several
 * folds follows, in each pass, the one that works it most in the pose among those with
 * passes left.
 *
 * The skin is blended by its joints after its rest displacements, so the
 * change of a posed vertex goes back through its own blend into them.
 *
 * @param groups The mesh's rest points in first occurrence order.
 * @param topology Optional precomputed immutable rest seam groups and directed
 *   neighbors for a compatible mesh/patch, reused without rescanning indices.
 * @returns The evaluator. It adds the fairing at one pose to displacements that
 *   are zero, and returns the greatest distance by which a posed vertex stays short of it, as
 *   `restoreSkinOffset` limits the way back. Given `requested` source vertices, it
 *   writes the same displacements for them alone, relaxes only the points they
 *   depend on through the passes and returns the greatest shortfall among them.
 * @reference [Humanoit](https://github.com/azakhary/humanoit): crease fairing bells,
 *   overlapping fold weighting, and angular onset passes (applied here with bend onset
 *   so the rest skin keeps its own shape)
 */
export function prepareSkinFolds(
  mesh: IAutoMovieMesh,
  correctives: IAutoMovieMeshSkinCorrectives,
  rest: readonly IAutoMovieResolvedBone[],
  groups: Int32Array,
  topology?: ISkinFoldTopology,
): (
  posed: readonly IAutoMovieResolvedBone[],
  offsets: Float64Array,
  written?: number[],
  transforms?: ReturnType<typeof prepareJointTransforms>,
  requested?: ArrayLike<number>,
) => number {
  const readGains: ReturnType<typeof prepareSkinFoldGains> = prepareSkinFoldGains(correctives.folds, rest);
  let fair: ReturnType<typeof prepareFairing> | undefined;
  const gains: Float64Array = new Float64Array(correctives.folds.length);

  return (posed, offsets, written, transforms, requested): number => {
    const activeFoldCount: number = readGains(posed, gains);
    if (activeFoldCount === 0) return 0;
    // A pose below onset never reads moved vertices or builds their graph.
    fair ??= prepareFairing(mesh, correctives, rest, groups, topology);
    return fair(posed, offsets, gains, activeFoldCount, written, transforms, requested);
  };
}

/** Build once on the first working pose. Only the gains change after that. */
function prepareFairing(
  mesh: IAutoMovieMesh,
  { folds, moved }: IAutoMovieMeshSkinCorrectives,
  rest: readonly IAutoMovieResolvedBone[],
  groups: Int32Array,
  topology?: ISkinFoldTopology,
): (
  posed: readonly IAutoMovieResolvedBone[],
  offsets: Float64Array,
  gains: Float64Array,
  activeFoldCount: number,
  written?: number[],
  transforms?: ReturnType<typeof prepareJointTransforms>,
  requested?: ArrayLike<number>,
) => number {
  const positions: ArrayLike<number> = mesh.positions;
  const skin: IAutoMovieMeshSkin = mesh.skin!;
  const vertexCount: number = positions.length / 3;
  const indices: ArrayLike<number> = skinFoldIndices(mesh);

  // Each vertex's folds with its share in them, and its largest share.
  const share: Float64Array = new Float64Array(vertexCount);
  const within: Map<number, [fold: number, share: number][]> = new Map();
  const foldCount: number = folds.length;
  for (let i: number = 0; i < moved.length; ++i) {
    const v: number = moved[i]!;
    const px: number = positions[3 * v]!;
    const py: number = positions[3 * v + 1]!;
    const pz: number = positions[3 * v + 2]!;
    let own: [number, number][] | null = null;
    let bestShare: number = share[v]!;
    for (let k: number = 0; k < foldCount; ++k) {
      const { center, radius, plateau, share: whole } = folds[k]!;
      const s: number =
        whole *
        foldBell((px - center.x) / radius.x, plateau) *
        foldBell((py - center.y) / radius.y, plateau) *
        foldBell((pz - center.z) / radius.z, plateau);
      if (s <= 0) continue;
      if (own === null) own = [];
      own.push([k, s]);
      if (s > bestShare) bestShare = s;
    }
    if (own !== null) {
      share[v] = bestShare;
      within.set(v, own);
    }
  }

  let nodes: number[][];
  let count: number;
  let starts: Int32Array;
  let columns: Int32Array;

  if (
    topology !== undefined &&
    topology.vertexCount === vertexCount &&
    topology.indexCount === indices.length &&
    (groups === topology.groupOf ||
      groups.every((group, v) => topology.groupOf[v] === group))
  ) {
    const {
      groupOffsets,
      groupVertices,
      neighborOffsets,
      neighbors,
    } = topology;
    const groupCount: number = groupOffsets.length - 1;
    const nodeOfGroup: Int32Array = new Int32Array(groupCount).fill(-1);
    const foldGroups: number[] = [];
    nodes = [];

    // Identify fold-active groups in exact input group order (all copies have share !== 0).
    for (let g: number = 0; g < groupCount; ++g) {
      const gStart: number = groupOffsets[g]!;
      const gEnd: number = groupOffsets[g + 1]!;
      let allActive: boolean = gStart < gEnd;
      for (let p: number = gStart; p < gEnd; ++p) {
        if (share[groupVertices[p]!] === 0) {
          allActive = false;
          break;
        }
      }
      if (!allActive) continue;
      // Only include groups that belong to at least one triangle (matching near scan).
      if (neighborOffsets[g] === neighborOffsets[g + 1]) continue;
      nodeOfGroup[g] = nodes.length;
      const copies: number[] = new Array<number>(gEnd - gStart);
      for (let p: number = gStart; p < gEnd; ++p)
        copies[p -
        gStart] = groupVertices[p]!;
      nodes.push(copies);
      foldGroups.push(g);
    }
    count = nodes.length;

    // Collect directed neighbors of each active fold node, appending boundary neighbor groups after fold nodes.
    starts = new Int32Array(count + 1);
    let totalEdges: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const g: number = foldGroups[i]!;
      totalEdges += neighborOffsets[g + 1]! - neighborOffsets[g]!;
      starts[i + 1] = totalEdges;
    }
    columns = new Int32Array(totalEdges);
    let edgeWrite: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const g: number = foldGroups[i]!;
      const nEnd: number = neighborOffsets[g + 1]!;
      for (let k: number = neighborOffsets[g]!; k < nEnd; ++k) {
        const nbGroup: number = neighbors[k]!;
        let nbNode: number = nodeOfGroup[nbGroup]!;
        if (nbNode === -1) {
          const gStart: number = groupOffsets[nbGroup]!;
          const gEnd: number = groupOffsets[nbGroup + 1]!;
          const copies: number[] = new Array<number>(gEnd - gStart);
          for (let p: number = gStart; p < gEnd; ++p)
            copies[p -
            gStart] = groupVertices[p]!;
          nbNode = nodes.length;
          nodeOfGroup[nbGroup] = nbNode;
          nodes.push(copies);
        }
        columns[edgeWrite++] = nbNode;
      }
    }
  } else {
    // Discover only points of triangles that touch the active patch.
    const near: Uint8Array = new Uint8Array(vertexCount);
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (share[a] !== 0 || share[b] !== 0 || share[c] !== 0) {
        near[a] = 1;
        near[b] = 1;
        near[c] = 1;
      }
    }
    // Keep first near occurrence order, then include every copy of these
    // points, even an inactive copy outside the patch that pins its seam.
    const spot: Int32Array = new Int32Array(vertexCount).fill(-1);
    const found: number[][] = [];
    for (let v: number = 0; v < vertexCount; ++v) {
      const group: number = groups[v]!;
      if (near[v] && spot[group] === -1) spot[group] = found.push([]) - 1;
    }
    const spotOf: Int32Array = new Int32Array(vertexCount);
    for (let v: number = 0; v < vertexCount; ++v) {
      const at: number = spot[groups[v]!]!;
      spotOf[v] = at;
      if (at >= 0) found[at]!.push(v);
    }
    nodes = [];
    /** The node of each point, or -1. */
    const node: Int32Array = new Int32Array(found.length).fill(-1);
    for (let at: number = 0; at < found.length; ++at) {
      const copies: number[] = found[at]!;
      if (copies.every((v) => share[v] !== 0))
        node[at] = nodes.push(copies) - 1;
    }
    count = nodes.length;
    const rings: Set<number>[] = Array.from(
      { length: count },
      (): Set<number> => new Set(),
    );
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (share[a] === 0 && share[b] === 0 && share[c] === 0) continue;
      const atA: number = spotOf[a]!;
      if (node[atA] === -1) node[atA] = nodes.push(found[atA]!) - 1;
      const nA: number = node[atA]!;
      const atB: number = spotOf[b]!;
      if (node[atB] === -1) node[atB] = nodes.push(found[atB]!) - 1;
      const nB: number = node[atB]!;
      const atC: number = spotOf[c]!;
      if (node[atC] === -1) node[atC] = nodes.push(found[atC]!) - 1;
      const nC: number = node[atC]!;
      if (nA < count) {
        rings[nA]!.add(nB);
        rings[nA]!.add(nC);
      }
      if (nB < count) {
        rings[nB]!.add(nC);
        rings[nB]!.add(nA);
      }
      if (nC < count) {
        rings[nC]!.add(nA);
        rings[nC]!.add(nB);
      }
    }
    starts = new Int32Array(count + 1);
    for (let i: number = 0; i < count; ++i)
      starts[i + 1] = starts[i]! + rings[i]!.size;
    columns = new Int32Array(starts[count]!);
    let colWrite: number = 0;
    for (let i: number = 0; i < count; ++i)
      for (const nb of rings[i]!) columns[colWrite++] = nb;
  }

  // Flatten per-node fold shares into compact typed CSR arrays.
  const workStarts: Int32Array = new Int32Array(count + 1);
  for (let i: number = 0; i < count; ++i) {
    const own: [number, number][] = within.get(nodes[i]![0]!)!;
    workStarts[i + 1] = workStarts[i]! + own.length;
  }
  const workFold: Int32Array = new Int32Array(workStarts[count]!);
  const workShare: Float64Array = new Float64Array(workStarts[count]!);
  const foldPasses: Uint32Array = Uint32Array.from(
    folds,
    (fold) => fold.passes,
  );
  const foldNodeCounts: Int32Array = new Int32Array(foldCount);
  let workWrite: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const own: [number, number][] = within.get(nodes[i]![0]!)!;
    for (let j: number = 0; j < own.length; ++j) {
      const foldIndex: number = own[j]![0];
      workFold[workWrite] = foldIndex;
      workShare[workWrite] = own[j]![1];
      ++foldNodeCounts[foldIndex]!;
      ++workWrite;
    }
  }
  // Pre-index active nodes per fold in ascending node order so poses only touch folds with positive gain.
  const foldNodeStarts: Int32Array = new Int32Array(foldCount + 1);
  for (let k: number = 0; k < foldCount; ++k)
    foldNodeStarts[k + 1] = foldNodeStarts[k]! + foldNodeCounts[k]!;
  const foldNodeIds: Int32Array = new Int32Array(foldNodeStarts[foldCount]!);
  const foldNodeWrite: Int32Array = foldNodeStarts.slice(0, foldCount);
  for (let i: number = 0; i < count; ++i) {
    const wEnd: number = workStarts[i + 1]!;
    for (let w: number = workStarts[i]!; w < wEnd; ++w) {
      const foldIndex: number = workFold[w]!;
      const slot: number = foldNodeWrite[foldIndex]!;
      foldNodeWrite[foldIndex] = slot + 1;
      foldNodeIds[slot] = i;
    }
  }

  const stride: number = skin.influences ?? 4;
  const sourceCount: number = nodes.length;
  const subPositions: number[] = new Array<number>(3 * sourceCount);
  const subBoneIndices: Uint16Array = new Uint16Array(stride * sourceCount);
  const subWeights: number[] = new Array<number>(stride * sourceCount);
  for (let i: number = 0; i < sourceCount; ++i) {
    const v: number = nodes[i]![0]!;
    subPositions[3 * i] = positions[3 * v]!;
    subPositions[3 * i + 1] = positions[3 * v + 1]!;
    subPositions[3 * i + 2] = positions[3 * v + 2]!;
    const fromOff: number = stride * v;
    const toOff: number = stride * i;
    for (let k: number = 0; k < stride; ++k) {
      subBoneIndices[toOff + k] = skin.boneIndices[fromOff + k]!;
      subWeights[toOff + k] = skin.weights[fromOff + k]!;
    }
  }
  const evaluate: ReturnType<typeof prepareSkinBlend> = prepareSkinBlend(
    {
      positions: subPositions,
      normals: null,
      uvs: null,
      indices: null,
      skin: {
        ...skin,
        correctives: undefined,
        boneIndices: subBoneIndices,
        weights: subWeights,
      },
    },
    rest,
    undefined,
  );
  const blended: Float64Array = new Float64Array(3 * sourceCount);
  const points: Float64Array = new Float64Array(blended.length);
  const next: Float64Array = new Float64Array(3 * count);
  const matrices: Float64Array = new Float64Array(9 * count);
  /** What each node takes of the way in its next pass, and the pass at which that ends. */
  const shares: Float64Array = new Float64Array(count);
  const turns: Uint32Array = new Uint32Array(count);
  const activeNodes: Int32Array = new Int32Array(count);
  // Active rows come first, followed by their stationary neighbours.
  // Jacobi passes update only active rows, so one ring suffices at every pass.
  const selected: Int32Array = new Int32Array(sourceCount);
  const selectedMark: Uint8Array = new Uint8Array(sourceCount);
  const candidateNodes: Int32Array = new Int32Array(count);
  const candidateStamp: Uint32Array = new Uint32Array(count);
  let currentStamp: number = 0;
  /** What a read of some vertices needs, prepared on the first one. */
  let support: ReturnType<typeof prepareSupport> | undefined;

  return (posed, offsets, gains, activeFoldCount, written, transforms, requested): number => {
    if (requested !== undefined) {
      support ??= prepareSupport();
      return fairRequested(support, requested, posed, offsets, gains, written, transforms);
    }
    // Collect only nodes touched by folds with positive gain, preserving exact winner tie order.
    let candidateCount: number = 0;
    if (activeFoldCount === foldCount) {
      candidateCount = count;
    } else {
      ++currentStamp;
      if (currentStamp === 0xffffffff) {
        candidateStamp.fill(0);
        currentStamp = 1;
      }
      for (let k: number = 0; k < foldCount; ++k) {
        if (gains[k] === 0) continue;
        const end: number = foldNodeStarts[k + 1]!;
        for (let p: number = foldNodeStarts[k]!; p < end; ++p) {
          const i: number = foldNodeIds[p]!;
          if (candidateStamp[i] !== currentStamp) {
            candidateStamp[i] = currentStamp;
            candidateNodes[candidateCount++] = i;
          }
        }
      }
    }

    let activeCount: number = 0;
    for (let c: number = 0; c < candidateCount; ++c) {
      const i: number = activeFoldCount === foldCount ? c : candidateNodes[c]!;
      if (!schedule(i, gains, 0)) continue;
      activeNodes[activeCount] = i;
      selected[activeCount] = i;
      selectedMark[i] = 1;
      ++activeCount;
    }
    if (activeCount === 0) return 0;

    let size: number = activeCount;
    for (let a: number = 0; a < activeCount; ++a) {
      const i: number = selected[a]!;
      for (let k: number = starts[i]!; k < starts[i + 1]!; ++k) {
        const j: number = columns[k]!;
        if (selectedMark[j]) continue;
        selectedMark[j] = 1;
        selected[size++] = j;
      }
    }
    for (let a: number = 0; a < size; ++a) selectedMark[selected[a]!] = 0;
    evaluate(posed, undefined, undefined, transforms)(selected.subarray(0, size), matrices.subarray(0, 9 * activeCount), blended);
    for (let a: number = 0; a < size; ++a) {
      const o: number = 3 * selected[a]!;
      points[o] = blended[o]!;
      points[o + 1] = blended[o + 1]!;
      points[o + 2] = blended[o + 2]!;
    }
    // Compact the active relaxation schedule after each Jacobi barrier so expired nodes are never revisited.
    let scheduledCount: number = activeCount;
    for (let pass: number = 0; scheduledCount > 0; ++pass) {
      for (let a: number = 0; a < scheduledCount; ++a) relax(activeNodes[a]!);
      let nextScheduled: number = 0;
      const nextPass: number = pass + 1;
      for (let a: number = 0; a < scheduledCount; ++a) {
        const i: number = activeNodes[a]!;
        const o: number = 3 * i;
        points[o] = next[o]!;
        points[o + 1] = next[o + 1]!;
        points[o + 2] = next[o + 2]!;
        if (turns[i]! > nextPass || schedule(i, gains, nextPass))
          activeNodes[nextScheduled++] = i;
      }
      scheduledCount = nextScheduled;
    }
    let short: number = 0;
    for (let a: number = 0; a < activeCount; ++a)
      short = Math.max(short, restore(selected[a]!, 9 * a, offsets, written));
    return short;
  };

  /** The working node of each vertex and the storage of the dependency walk. */
  function prepareSupport(): {
    readonly nodeOf: Int32Array;
    /** Passes of a node whose values some requested vertex depends on. */
    readonly depth: Uint32Array;
    /** Passes after which nothing works a node in this pose, or zero. */
    readonly passes: Uint32Array;
  } {
    const nodeOf: Int32Array = new Int32Array(vertexCount).fill(-1);
    for (let i: number = 0; i < count; ++i)
      for (const v of nodes[i]!) nodeOf[v] = i;
    return { nodeOf, depth: new Uint32Array(count), passes: new Uint32Array(count) };
  }

  /**
   * Fair the requested vertices alone. A Jacobi pass reads each neighbor at the
   * pass before, so the dependencies of a value are walked back through the
   * passes and every relaxed value is the one the whole fold takes.
   */
  function fairRequested(
    { nodeOf, depth, passes }: ReturnType<typeof prepareSupport>,
    requested: ArrayLike<number>,
    posed: readonly IAutoMovieResolvedBone[],
    offsets: Float64Array,
    gains: Float64Array,
    written: number[] | undefined,
    transforms: ReturnType<typeof prepareJointTransforms> | undefined,
  ): number {
    const reach: number[] = [];
    const levels: number[][] = [];
    function need(i: number, want: number): void {
      if (depth[i] === 0) {
        if (want === 0) return;
        reach.push(i);
      }
      if (want <= depth[i]!) return;
      depth[i] = want;
      (levels[want] ??= []).push(i);
    }
    function total(i: number): number {
      let most: number = 0;
      for (let w: number = workStarts[i]!; w < workStarts[i + 1]!; ++w) {
        const fold: number = workFold[w]!;
        if (gains[fold]! * workShare[w]! > 0 && foldPasses[fold]! > most)
          most = foldPasses[fold]!;
      }
      return most;
    }
    for (let at: number = 0; at < requested.length; ++at) {
      const i: number = nodeOf[requested[at]!]!;
      if (i < 0 || depth[i] !== 0) continue;
      passes[i] = total(i);
      need(i, passes[i]!);
    }
    // The requested nodes come first, because only their blends are restored.
    const targets: number = reach.length;
    if (targets === 0) return 0;

    // A value moves only to a lower level, so each level is complete when read.
    for (let level: number = levels.length - 1; level > 1; --level)
      for (const i of levels[level] ?? []) {
        if (depth[i] !== level) continue;
        for (let k: number = starts[i]!; k < starts[i + 1]!; ++k) {
          const j: number = columns[k]!;
          if (j >= count) continue;
          if (depth[j] === 0) passes[j] = total(j);
          need(j, Math.min(level - 1, passes[j]!));
        }
      }

    let size: number = 0;
    for (const i of reach) {
      selected[size++] = i;
      selectedMark[i] = 1;
    }
    for (let a: number = 0; a < reach.length; ++a) {
      const i: number = selected[a]!;
      for (let k: number = starts[i]!; k < starts[i + 1]!; ++k) {
        const j: number = columns[k]!;
        if (selectedMark[j]) continue;
        selectedMark[j] = 1;
        selected[size++] = j;
      }
    }
    for (let a: number = 0; a < size; ++a) selectedMark[selected[a]!] = 0;
    evaluate(posed, undefined, undefined, transforms)(selected.subarray(0, size), matrices.subarray(0, 9 * targets), blended);
    for (let a: number = 0; a < size; ++a) {
      const o: number = 3 * selected[a]!;
      points[o] = blended[o]!;
      points[o + 1] = blended[o + 1]!;
      points[o + 2] = blended[o + 2]!;
    }

    let scheduledCount: number = 0;
    for (const i of reach)
      if (schedule(i, gains, 0)) activeNodes[scheduledCount++] = i;
    for (let pass: number = 0; scheduledCount > 0; ++pass) {
      for (let a: number = 0; a < scheduledCount; ++a) relax(activeNodes[a]!);
      let nextScheduled: number = 0;
      const nextPass: number = pass + 1;
      for (let a: number = 0; a < scheduledCount; ++a) {
        const i: number = activeNodes[a]!;
        const o: number = 3 * i;
        points[o] = next[o]!;
        points[o + 1] = next[o + 1]!;
        points[o + 2] = next[o + 2]!;
        if (depth[i]! > nextPass && (turns[i]! > nextPass || schedule(i, gains, nextPass)))
          activeNodes[nextScheduled++] = i;
      }
      scheduledCount = nextScheduled;
    }
    let short: number = 0;
    for (let a: number = 0; a < targets; ++a)
      short = Math.max(short, restore(selected[a]!, 9 * a, offsets, written));
    for (const i of reach) depth[i] = 0;
    return short;
  }

  /** Set what works a node after the passes that are spent. Returns whether anything does. */
  function schedule(i: number, gains: Float64Array, spent: number): boolean {
    const at: number = pickWorkingFold(
      gains, foldPasses, workFold, workShare, workStarts[i]!, workStarts[i + 1]!, spent,
    );
    if (at < 0) return false;
    const fold: number = workFold[at]!;
    shares[i] = gains[fold]! * workShare[at]!;
    turns[i] = foldPasses[fold]!;
    return true;
  }

  /** One pass over a node, into `next`. */
  function relax(i: number): void {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    const start: number = starts[i]!;
    const end: number = starts[i + 1]!;
    for (let k: number = start; k < end; ++k) {
      const at: number = 3 * columns[k]!;
      x += points[at]!;
      y += points[at + 1]!;
      z += points[at + 2]!;
    }
    const s: number = shares[i]!;
    const each: number = s / (end - start);
    const o: number = 3 * i;
    next[o] = (1 - s) * points[o]! + each * x;
    next[o + 1] = (1 - s) * points[o + 1]! + each * y;
    next[o + 2] = (1 - s) * points[o + 2]! + each * z;
  }

  /** Add a node's posed change, taken back through its blend, to its copies. Returns what is short of it. */
  function restore(
    i: number,
    matrix: number,
    offsets: Float64Array,
    written?: number[],
  ): number {
    const o: number = 3 * i;
    const x: number = points[o]! - blended[o]!;
    const y: number = points[o + 1]! - blended[o + 1]!;
    const z: number = points[o + 2]! - blended[o + 2]!;
    const copies: number[] = nodes[i]!;
    let short: number = 0;
    for (const v of copies) {
      written?.push(v);
      short = restoreSkinOffset(matrices, matrix, x, y, z, offsets, 3 * v);
    }
    // All copies share the matrix and the way.
    return short;
  }
}
