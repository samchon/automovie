import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import type { IBoneHeat } from "./IBoneHeat";
import type { IBoneHeatInput } from "./IBoneHeatInput";
import { prepareHeatBounds } from "./prepareHeatBounds";
import { solveCoverHeat } from "./solveCoverHeat";

/**
 * How far each vertex of a surface follows each bone.
 *
 * A bone held at one gives heat to the surface while the others are held at zero, and the
 * temperature at rest is its weight: `-Δw + Hw = Hp`. A vertex takes heat by `H = 1 / d²`
 * from one bone alone, the nearest at the distance `d` of those to which the straight way
 * runs inside the body. Of `k` bones equally near, each gives `1 / d²`. Where the weights
 * are known, they stay and pass heat on to their neighbours.
 *
 * The paper gives no heat to a vertex whose nearest bone of all is hidden from it. On a trunk
 * that is a wide field, such as the top of a breast under the collarbone, and it would follow
 * whatever lies around it: the arm. A bone behind it that it does see is the better answer.
 *
 * The share of one bone fades into that of the next over about `d`, which the paper means as
 * the thickness of a limb. Where a thin limb leaves a thick body, the bones of the body lie
 * much deeper than the limb is thick, and `d` would carry the turn of the limb across the
 * whole body. So `d` counts at a joint no more than the segment that turns there is thick,
 * and may grow by a quarter of the way from the joint. Every vertex reads every joint, so
 * the heat has no step where the nearest bone changes.
 *
 * `Δ` is the cotangent Laplacian that the paper takes from Meyer et al. 2003. Every row is
 * multiplied by its vertex's area, which makes the system symmetric. The area is a third of
 * the triangles around, so that all of the surface counts once.
 *
 * The law reads bones and a surface alone, so a person, a horse and a glove are the same to it.
 *
 * @reference Baran and Popović 2007, "Automatic rigging and animation of 3D characters",
 *   section 4, equation 1.
 */
export function boneHeat(
  { vertices, triangles, bones, tolerance, sees, held = new Map(), holdMore, joints = [] }: IBoneHeatInput,
): IBoneHeat {
  const count: number = vertices.length;
  const boneCount: number = bones.length;
  let barCount: number = 0;
  for (let b: number = 0; b < boneCount; ++b) barCount += bones[b]!.length;
  if (barCount === 0) throw new RangeError("A surface needs a bone to follow");

  const areas: Float64Array = new Float64Array(count);
  const edges: Map<number, IQuadraticEdge> = new Map();
  /** A vertex nearer to the first one of the same connected piece, or itself. */
  const joined: Int32Array = new Int32Array(count);
  for (let i: number = 0; i < count; ++i) joined[i] = i;

  const sliverSq: number = 16 * Number.EPSILON * (16 * Number.EPSILON);
  const addCotangentEdge = (a: number, b: number, flow: number): void => {
    const row: number = a < b ? a : b;
    const column: number = a < b ? b : a;
    const edgeKey: number = row * count + column;
    const edge = edges.get(edgeKey);
    if (edge) edge.value -= flow;
    else edges.set(edgeKey, { row, column, value: -flow });
    const fa: number = first(a);
    const fb: number = first(b);
    if (fa < fb) joined[fb] = fa;
    else if (fb < fa) joined[fa] = fb;
  };

  for (let i: number = 0; i < triangles.length; i += 3) {
    const i0: number = triangles[i]!;
    const i1: number = triangles[i + 1]!;
    const i2: number = triangles[i + 2]!;
    const v0: IAutoMovieVector3 = vertices[i0]!;
    const v1: IAutoMovieVector3 = vertices[i1]!;
    const v2: IAutoMovieVector3 = vertices[i2]!;
    const v0x: number = v0.x;
    const v0y: number = v0.y;
    const v0z: number = v0.z;
    const v1x: number = v1.x;
    const v1y: number = v1.y;
    const v1z: number = v1.z;
    const v2x: number = v2.x;
    const v2y: number = v2.y;
    const v2z: number = v2.z;
    const e01x: number = v1x - v0x;
    const e01y: number = v1y - v0y;
    const e01z: number = v1z - v0z;
    const e02x: number = v2x - v0x;
    const e02y: number = v2y - v0y;
    const e02z: number = v2z - v0z;
    const e12x: number = v2x - v1x;
    const e12y: number = v2y - v1y;
    const e12z: number = v2z - v1z;
    const cx: number = e01y * e02z - e01z * e02y;
    const cy: number = e01z * e02x - e01x * e02z;
    const cz: number = e01x * e02y - e01y * e02x;
    const twiceSq: number = cx * cx + cy * cy + cz * cz;
    const s01: number = e01x * e01x + e01y * e01y + e01z * e01z;
    const s02: number = e02x * e02x + e02y * e02y + e02z * e02z;
    const s12: number = e12x * e12x + e12y * e12y + e12z * e12z;
    const maxProd: number = Math.max(s01 * s02, s01 * s12, s02 * s12);
    // A collinear or zero-area triangle (cross product within binary64 rounding noise) carries no heat.
    if (twiceSq > sliverSq * maxProd && twiceSq < Infinity) {
      // Valid non-degenerate triangle.
    } else {
      continue;
    }
    // Compute triangle area norm once per face and reuse across all three opposite cotangents.
    const twice: number = Math.sqrt(twiceSq);
    const sixth: number = twice / 6;
    const halfInvTwice: number = 0.5 / twice;
    areas[i0]! += sixth;
    areas[i1]! += sixth;
    areas[i2]! += sixth;
    const flow0: number = (e01x * e02x + e01y * e02y + e01z * e02z) * halfInvTwice;
    const flow1: number = -(e12x * e01x + e12y * e01y + e12z * e01z) * halfInvTwice;
    const flow2: number = (e02x * e12x + e02y * e12y + e02z * e12z) * halfInvTwice;
    addCotangentEdge(i1, i2, flow0);
    addCotangentEdge(i2, i0, flow1);
    addCotangentEdge(i0, i1, flow2);
  }

  // Pack all bone segments and joints into contiguous typed buffers once.
  const barBone: Int32Array = new Int32Array(barCount);
  const barLocal: Int32Array = new Int32Array(barCount);
  const barFromX: Float64Array = new Float64Array(barCount);
  const barFromY: Float64Array = new Float64Array(barCount);
  const barFromZ: Float64Array = new Float64Array(barCount);
  const barDx: Float64Array = new Float64Array(barCount);
  const barDy: Float64Array = new Float64Array(barCount);
  const barDz: Float64Array = new Float64Array(barCount);
  const barLenSq: Float64Array = new Float64Array(barCount);
  let barWrite: number = 0;
  for (let bone: number = 0; bone < boneCount; ++bone) {
    const bars = bones[bone]!;
    for (let j: number = 0; j < bars.length; ++j) {
      const [from, to] = bars[j]!;
      const dx: number = to.x - from.x;
      const dy: number = to.y - from.y;
      const dz: number = to.z - from.z;
      const sq: number = dx * dx + dy * dy + dz * dz;
      barBone[barWrite] = bone;
      barLocal[barWrite] = j;
      barFromX[barWrite] = from.x;
      barFromY[barWrite] = from.y;
      barFromZ[barWrite] = from.z;
      barDx[barWrite] = dx;
      barDy[barWrite] = dy;
      barDz[barWrite] = dz;
      barLenSq[barWrite] = sq;
      ++barWrite;
    }
  }

  const jointCount: number = joints.length;
  const jointX: Float64Array = new Float64Array(jointCount);
  const jointY: Float64Array = new Float64Array(jointCount);
  const jointZ: Float64Array = new Float64Array(jointCount);
  const jointR: Float64Array = new Float64Array(jointCount);
  for (let j: number = 0; j < jointCount; ++j) {
    const joint = joints[j]!;
    jointX[j] = joint.at.x;
    jointY[j] = joint.at.y;
    jointZ[j] = joint.at.z;
    jointR[j] = joint.radius;
  }

  const group = 8;
  const many = count - held.size >= group;
  const barBound = many && barCount >= 2 * group
    ? prepareHeatBounds(barFromX, barFromY, barFromZ, group, { dx: barDx, dy: barDy, dz: barDz })
    : undefined;
  const jointBound = many && jointCount >= 2 * group
    ? prepareHeatBounds(jointX, jointY, jointZ, group, { radius: jointR, widening: WIDENING })
    : undefined;
  const skipped = barBound && new Uint8Array(Math.ceil(barCount / group));

  /** The first vertex of each piece that has a heated or a held one. */
  const warm: Set<number> = new Set();
  /** What each vertex that sees no bone would take from its nearest ones. */
  const cold: (readonly [vertex: number, bones: readonly number[], heat: number])[] = [];

  const wayDistSq: Float64Array = new Float64Array(barCount);
  const wayShare: Float64Array = new Float64Array(barCount);
  const wayPx: Float64Array = new Float64Array(barCount);
  const wayPy: Float64Array = new Float64Array(barCount);
  const wayPz: Float64Array = new Float64Array(barCount);
  const wayOrder: Int32Array = new Int32Array(barCount);
  const seenStamp: Int32Array = new Int32Array(boneCount);
  const seenList: Int32Array = new Int32Array(boneCount);
  let stamp: number = 0;
  const scratchPoint: { x: number; y: number; z: number } = {
    x: 0,
    y: 0,
    z: 0,
  };

  // Only a second binding needs to remember sources. After the search the
  // vertex area is no longer read, so its slot can hold the heat per bone.
  const source: Int32Array | undefined = holdMore && new Int32Array(count);
  const ties: Map<number, Int32Array> | undefined = holdMore && new Map();
  let seenCount: number = 0;
  const initial: IBoneHeat = bind(held, false);
  if (!holdMore) return initial;
  const fixed: Map<number, ReadonlyMap<number, number>> = new Map(held);
  for (const [i, shares] of holdMore(initial))
    if (!fixed.has(i)) fixed.set(i, shares);
  return fixed.size === held.size ? initial : bind(fixed, true);

  function bind(
    fixed: NonNullable<IBoneHeatInput["held"]>,
    repeat: boolean,
  ): IBoneHeat {
    // Replacing a visible source with a hold keeps its piece warm. A new
    // hold in a blind piece removes the fallback sources on the whole piece.
    for (const i of fixed.keys()) warm.add(first(i));
    const free: number[] = [];
    const place: Int32Array = new Int32Array(count).fill(-1);
    for (let i: number = 0; i < count; ++i)
      if (!fixed.has(i)) place[i] = free.push(i) - 1;
    const freeCount: number = free.length;
    const heats: Float64Array = new Float64Array(freeCount);
    const loads: (Float64Array | undefined)[] = new Array(boneCount);
    function load(bone: number): Float64Array {
      loads[bone] ??= new Float64Array(freeCount);
      return loads[bone]!;
    }
    function take(at: number, bone: number, heat: number): void {
      load(bone)[at]! += heat;
      heats[at]! += heat;
    }
    for (let at: number = 0; at < freeCount; ++at) {
      const i: number = free[at]!;
      if (repeat) {
        const slot: number = source![i]!;
        if (slot > 0) take(at, slot - 1, areas[i]!);
        else if (slot < 0)
          for (const bone of ties!.get(i)!) take(at, bone, areas[i]!);
        continue;
      }
      const heat: number = search(i);
      if (seenCount === 0) continue;
      for (let s: number = 0; s < seenCount; ++s) take(at, seenList[s]!, heat);
      if (source) {
        areas[i] = heat;
        source[i] = seenCount === 1 ? seenList[0]! + 1 : -1;
        if (seenCount > 1) ties!.set(i, seenList.slice(0, seenCount));
      }
    }
    const blind: Set<number> = new Set();
    for (const [i, near, heat] of cold) {
      const root: number = first(i);
      if (warm.has(root)) continue;
      blind.add(root);
      for (const bone of near) take(place[i]!, bone, heat);
    }

    // A held vertex leaves the system and gives its neighbours a load.
    const open: IQuadraticEdge[] = [];
    for (const { row, column, value } of edges.values()) {
      const from: number = place[row]!;
      const to: number = place[column]!;
      if (from !== -1 && to !== -1) {
        open.push({ row: from, column: to, value });
        continue;
      }
      if (from === -1 && to === -1) continue;
      const known: number = from === -1 ? row : column;
      const unknown: number = from === -1 ? column : row;
      const at: number = place[unknown]!;
      heats[at]! -= value;
      for (const [bone, share] of fixed.get(known)!)
        load(bone)[at]! -= value * share;
    }
    const weights: Float64Array[] = bones.map(() => new Float64Array(count));
    for (const [i, shares] of fixed)
      for (const [bone, share] of shares) weights[bone]![i] = share;
    if (!free.length) return { weights, blind: [...blind] };

    const taking: number[] = [];
    const freeLoads: Float64Array[] = [];
    for (let bone: number = 0; bone < boneCount; ++bone) {
      const column: Float64Array | undefined = loads[bone];
      if (column === undefined) continue;
      // A held edge can cancel a load exactly.
      for (let at: number = 0; at < freeCount; ++at) {
        if (column[at] === 0) continue;
        taking.push(bone);
        freeLoads.push(column);
        break;
      }
    }
    const takingCount: number = taking.length;
    const solved: readonly Float64Array[] = solveCoverHeat(
      heats,
      open,
      freeLoads,
    );
    // Two flat triangles whose angles across their edge exceed a half turn can carry a
    // share slightly past its ends. A weight has none there.
    for (let at: number = 0; at < freeCount; ++at) {
      const i: number = free[at]!;
      let sum: number = 0;
      for (let k: number = 0; k < takingCount; ++k) {
        const w: number = solved[k]![at]!;
        if (w > 0) sum += w;
      }
      for (let k: number = 0; k < takingCount; ++k) {
        const w: number = solved[k]![at]!;
        weights[taking[k]!]![i] = w > 0 ? w / sum : 0;
      }
    }
    return { weights, blind: [...blind] };
  }

  /** Leave the visible bones in seenList, in their original order. */
  function search(i: number): number {
    const vertex: IAutoMovieVector3 = vertices[i]!;
    const vx: number = vertex.x, vy: number = vertex.y, vz: number = vertex.z;
    let minDistSq: number = Infinity;
    let minBar: number = 0;
    function project(b: number): void {
      const fx: number = barFromX[b]!, fy: number = barFromY[b]!, fz: number = barFromZ[b]!;
      const lenSq: number = barLenSq[b]!;
      let share: number = 0;
      let px: number = fx, py: number = fy, pz: number = fz;
      if (lenSq > 0) {
        const dx: number = barDx[b]!, dy: number = barDy[b]!, dz: number = barDz[b]!;
        let t: number = ((vx -
          fx) * dx +
          (vy -
          fy) * dy +
          (vz -
          fz) * dz) /
          lenSq;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        share = t;
        px = fx + dx * t;
        py = fy + dy * t;
        pz = fz + dz * t;
      }
      const ex: number = vx - px, ey: number = vy - py, ez: number = vz - pz;
      const d2: number = ex * ex + ey * ey + ez * ez;
      wayDistSq[b] = d2;
      wayShare[b] = share;
      wayPx[b] = px;
      wayPy[b] = py;
      wayPz[b] = pz;
      if (d2 < minDistSq) {
        minDistSq = d2;
        minBar = b;
      }
    }

    if (barBound && skipped) {
      for (let start = 0; start < barCount; start += group) {
        if (start && barBound(start, vx, vy, vz) > Math.sqrt(minDistSq) + tolerance) {
          skipped[start / group] = 1;
          continue;
        }
        skipped[start / group] = 0;
        const end = Math.min(start + group, barCount);
        for (let b = start; b < end; ++b) project(b);
      }
    } else for (let b = 0; b < barCount; ++b) project(b);

    ++stamp;
    seenCount = 0;
    let least: number = Infinity;

    // Fast path: when the globally closest bar is visible, its distance fixes
    // `least` immediately and skips sorting all bars.
    scratchPoint.x = wayPx[minBar]!;
    scratchPoint.y = wayPy[minBar]!;
    scratchPoint.z = wayPz[minBar]!;
    const firstBone: number = barBone[minBar]!;
    if (sees(
      i,
      scratchPoint,
      firstBone,
      barLocal[minBar]!,
      wayShare[minBar]!,
    )) {
      least = Math.sqrt(minDistSq);
      seenStamp[firstBone] = stamp;
      seenList[seenCount++] = firstBone;
      const cutoff: number = least + tolerance;
      const cutoffSq: number = cutoff * cutoff * (1 + 4 * Number.EPSILON);
      for (let b: number = 0; b < barCount; ++b) {
        if (skipped && b % group === 0 && skipped[b / group]) {
          b += group - 1;
          continue;
        }
        if (b === minBar) continue;
        const d2: number = wayDistSq[b]!;
        if (d2 > cutoffSq) continue;
        if (Math.sqrt(d2) > cutoff) continue;
        const bone: number = barBone[b]!;
        if (seenStamp[bone] === stamp) continue;
        scratchPoint.x = wayPx[b]!;
        scratchPoint.y = wayPy[b]!;
        scratchPoint.z = wayPz[b]!;
        if (sees(i, scratchPoint, bone, barLocal[b]!, wayShare[b]!)) {
          seenStamp[bone] = stamp;
          seenList[seenCount++] = bone;
        }
      }
    } else {
      // A hidden nearest bar supplies no visible cutoff. Restore every
      // deferred projection before building the ordered visibility heap.
      if (skipped)
        for (let start = 0; start < barCount; start += group) {
          if (!skipped[start / group]) continue;
          const end = Math.min(start + group, barCount);
          for (let b = start; b < end; ++b) project(b);
        }
      // Floyd O(B) bottom-up min-heap ordered by `(wayDistSq[b], b)` (stable tie order),
      // extracting only until the cutoff instead of sorting all B bars.
      let heapSize: number = 0;
      for (let b: number = 0; b < barCount; ++b)
        if (b !== minBar) wayOrder[heapSize++] = b;
      for (let start: number = (heapSize >> 1) - 1; start >= 0; --start)
        siftDown(wayOrder, heapSize, start, wayDistSq);

      let cutoffSq: number = Infinity;
      while (heapSize > 0) {
        const b: number = wayOrder[0]!;
        const lastBar: number = wayOrder[--heapSize]!;
        if (heapSize > 0) {
          wayOrder[0] = lastBar;
          siftDown(wayOrder, heapSize, 0, wayDistSq);
        }
        const d2: number = wayDistSq[b]!;
        if (d2 > cutoffSq) break;
        const distance: number = Math.sqrt(d2);
        // The surface places its own points no finer than its tolerance.
        if (distance > least + tolerance) break;
        const bone: number = barBone[b]!;
        if (seenStamp[bone] === stamp) continue;
        scratchPoint.x = wayPx[b]!;
        scratchPoint.y = wayPy[b]!;
        scratchPoint.z = wayPz[b]!;
        if (!sees(i, scratchPoint, bone, barLocal[b]!, wayShare[b]!)) continue;
        seenStamp[bone] = stamp;
        seenList[seenCount++] = bone;
        if (distance < least) {
          least = distance;
          const cutoff: number = least + tolerance;
          cutoffSq = cutoff * cutoff * (1 + 4 * Number.EPSILON);
        }
      }
    }

    if (seenCount > 0) {
      warm.add(first(i));
      return heatOf(i, vx, vy, vz, least);
    }

    const nearestDist: number = Math.sqrt(minDistSq);
    const nearCutoff: number = nearestDist + tolerance;
    const nearCutoffSq: number = nearCutoff *
      nearCutoff *
      (1 +
      4 * Number.EPSILON);
    ++stamp;
    const nearBones: number[] = [];
    for (let b: number = 0; b < barCount; ++b) {
      const d2: number = wayDistSq[b]!;
      if (d2 > nearCutoffSq) continue;
      if (Math.sqrt(d2) > nearCutoff) continue;
      const bone: number = barBone[b]!;
      if (seenStamp[bone] === stamp) continue;
      seenStamp[bone] = stamp;
      nearBones.push(bone);
    }
    cold.push([i, nearBones, heatOf(i, vx, vy, vz, nearestDist)]);
    return 0;
  }

  /** The heat that a vertex takes from a bone at some distance. */
  function heatOf(
    i: number,
    vx: number,
    vy: number,
    vz: number,
    distance: number,
  ): number {
    let spread: number = distance;
    for (let j: number = 0; j < jointCount; ++j) {
      if (jointBound && j % group === 0 && jointBound(j, vx, vy, vz) > spread) {
        j += group - 1;
        continue;
      }
      const dx: number = vx - jointX[j]!;
      const dy: number = vy - jointY[j]!;
      const dz: number = vz - jointZ[j]!;
      const candidate: number = jointR[j]! +
        WIDENING * Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (candidate < spread) spread = candidate;
    }
    // A vertex on no triangle has nobody else to follow, so its heat needs no measure.
    const clamped: number = spread > tolerance ? spread : tolerance;
    return (areas[i]! || 1) / (clamped * clamped);
  }

  function first(i: number): number {
    let at: number = i;
    while (joined[at] !== at) {
      joined[at] = joined[joined[at]!]!;
      at = joined[at]!;
    }
    return at;
  }
}

/**
 * Restore the min-heap invariant at `index` under the strict stable key
 * `(distSq[bar], bar)` so ties extract lower bar indices first.
 */
function siftDown(
  heap: Int32Array,
  size: number,
  index: number,
  distSq: Float64Array,
): void {
  let i: number = index;
  const bar: number = heap[i]!;
  const d: number = distSq[bar]!;
  for (;;) {
    let child: number = (i << 1) + 1;
    if (child >= size) break;
    let bestBar: number = heap[child]!;
    let bestD: number = distSq[bestBar]!;
    const right: number = child + 1;
    if (right < size) {
      const rightBar: number = heap[right]!;
      const rightD: number = distSq[rightBar]!;
      if (rightD < bestD || (rightD === bestD && rightBar < bestBar)) {
        child = right;
        bestBar = rightBar;
        bestD = rightD;
      }
    }
    if (d < bestD || (d === bestD && bar < bestBar)) break;
    heap[i] = bestBar;
    i = child;
  }
  heap[i] = bar;
}

/**
 * How much the spread of heat may grow with the way from a joint. Own: at one quarter, the
 * share of a limb falls to a fifth of itself within twice the thickness of the limb.
 */
const WIDENING: number = 0.25;
