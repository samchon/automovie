import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Flat iterative typed-array bucketed k-d tree (`LEAF_LIMIT = 8`) with
 * `O(n log n)` deterministic quickselect construction and Wendland C2 compact
 * RBF weighting over the 32 nearest donors (radius `R` = 33rd nearest).
 *
 * Parameterized by `TRow` so `prepareHumanBodyWeightSamples` keeps a
 * monomorphic `Map<AutoMovieSkinJoint, number>` signature while
 * `prepareHumanBodyWeightSlotQuery` writes directly into flat slot scratch
 * arrays without duplicating the tree.
 *
 * Storing up to 8 contiguous donor points per leaf cuts tree nodes and
 * quickselect partitions by ~8x while preserving exact `(squared, vertex)`
 * tie-breaking and bit-identical Wendland C2 weights.
 *
 * References: Point Cloud Library `3346843ea6` (BSD-3-Clause) and `pbrt-v3`
 * `13d871faae` (BSD-2-Clause) flat iterative spatial trees; H. Wendland
 * (1995) compact C2 radial kernel `(1 - d / R)^4 (4 d / R + 1)`.
 */
export function prepareHumanBodyWeightSampleKernel<TRow>(
  positions: ArrayLike<number>,
  add: (row: TRow, vertex: number, share: number) => void,
  affinity: (vertex: number, normal: AutoMovieVector3Tuple) => number,
): (
  point: AutoMovieVector3Tuple,
  row: TRow,
  normal: AutoMovieVector3Tuple,
) => void {
  const count: number = positions.length / 3;
  // Every leaf holds >= 4 points once count > LEAF_LIMIT (or 1 leaf for count <= 8),
  // so total tree nodes is always <= max(1, count).
  const maxNodes: number = Math.max(1, count);
  const nodeLeft: Int32Array = new Int32Array(maxNodes).fill(-1);
  const nodeRight: Int32Array = new Int32Array(maxNodes).fill(-1);
  const nodeStart: Int32Array = new Int32Array(maxNodes);
  const nodeCount: Int32Array = new Int32Array(maxNodes);
  const leafSource: Int32Array = new Int32Array(count);
  const leafCoords: Float64Array = new Float64Array(3 * count);
  let totalNodes: number = 0;

  if (count > 0) {
    const order: Int32Array = new Int32Array(count);
    for (let i: number = 0; i < count; ++i) order[i] = i;

    const less = (vA: number, vB: number, split: number): boolean => {
      const ca: number = positions[3 * vA + split]!;
      const cb: number = positions[3 * vB + split]!;
      return ca < cb || (ca === cb && vA < vB);
    };

    const nthElement = (
      lo: number,
      hi: number,
      target: number,
      split: number,
    ): void => {
      let left: number = lo;
      let right: number = hi;
      while (left < right) {
        const mid: number = (left + right) >>> 1;
        const vLeft: number = order[left]!;
        const vMid: number = order[mid]!;
        const vRight: number = order[right]!;
        let pivotIndex: number = mid;
        if (less(vMid, vLeft, split)) {
          if (less(vRight, vMid, split)) pivotIndex = mid;
          else pivotIndex = less(vRight, vLeft, split) ? right : left;
        } else {
          if (less(vRight, vMid, split))
            pivotIndex = less(vLeft, vRight, split) ? right : left;
          else pivotIndex = mid;
        }
        const pivot: number = order[pivotIndex]!;
        order[pivotIndex] = order[right]!;
        order[right] = pivot;
        let store: number = left;
        for (let i: number = left; i < right; ++i) {
          const vi: number = order[i]!;
          if (less(vi, pivot, split)) {
            order[i] = order[store]!;
            order[store] = vi;
            ++store;
          }
        }
        order[right] = order[store]!;
        order[store] = pivot;
        if (store === target) break;
        if (store < target) left = store + 1;
        else right = store - 1;
      }
    };

    const buildLo: Int32Array = new Int32Array(64);
    const buildHi: Int32Array = new Int32Array(64);
    const buildParent: Int32Array = new Int32Array(64);
    const buildSide: Uint8Array = new Uint8Array(64);
    let buildTop: number = 1;
    buildLo[0] = 0;
    buildHi[0] = count - 1;
    buildParent[0] = -1;
    buildSide[0] = 0;
    let leafCursor: number = 0;

    while (buildTop > 0) {
      --buildTop;
      const lo: number = buildLo[buildTop]!;
      const hi: number = buildHi[buildTop]!;
      const parent: number = buildParent[buildTop]!;
      const side: number = buildSide[buildTop]!;
      const nodeId: number = totalNodes++;
      if (parent >= 0) {
        if (side === 0) nodeLeft[parent] = nodeId;
        else nodeRight[parent] = nodeId;
      }
      const spanLen: number = hi - lo + 1;
      if (spanLen <= LEAF_LIMIT) {
        nodeStart[nodeId] = leafCursor;
        nodeCount[nodeId] = spanLen;
        for (let i: number = lo; i <= hi; ++i) {
          const v: number = order[i]!;
          const dst: number = leafCursor++;
          leafSource[dst] = v;
          const vOff: number = 3 * v;
          const dOff: number = 3 * dst;
          leafCoords[dOff] = positions[vOff]!;
          leafCoords[dOff + 1] = positions[vOff + 1]!;
          leafCoords[dOff + 2] = positions[vOff + 2]!;
        }
        continue;
      }
      let minX: number = Infinity;
      let maxX: number = -Infinity;
      let minY: number = Infinity;
      let maxY: number = -Infinity;
      let minZ: number = Infinity;
      let maxZ: number = -Infinity;
      for (let i: number = lo; i <= hi; ++i) {
        const o: number = 3 * order[i]!;
        const x: number = positions[o]!;
        const y: number = positions[o + 1]!;
        const z: number = positions[o + 2]!;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      const spanX: number = maxX - minX;
      const spanY: number = maxY - minY;
      const spanZ: number = maxZ - minZ;
      let split: number = 0;
      let span: number = spanX;
      if (spanY > span) {
        span = spanY;
        split = 1;
      }
      if (spanZ > span) split = 2;

      const middle: number = lo + (spanLen >>> 1);
      nthElement(lo, hi, middle, split);

      buildLo[buildTop] = middle;
      buildHi[buildTop] = hi;
      buildParent[buildTop] = nodeId;
      buildSide[buildTop] = 1;
      ++buildTop;

      buildLo[buildTop] = lo;
      buildHi[buildTop] = middle - 1;
      buildParent[buildTop] = nodeId;
      buildSide[buildTop] = 0;
      ++buildTop;
    }
  }

  // Tight 3D AABB per node computed bottom-up in reverse preorder (pbrt-v3 BVH),
  // pruning far subtrees by exact 3-axis squared box distance rather than a
  // single split plane while preserving exact `(squared, vertex)` tie-breaking.
  const nodeBounds: Float64Array = new Float64Array(
    6 * Math.max(1, totalNodes),
  );
  for (let id: number = totalNodes - 1; id >= 0; --id) {
    const bo: number = 6 * id;
    const leafLen: number = nodeCount[id]!;
    if (leafLen > 0) {
      const start: number = nodeStart[id]!;
      const end: number = start + leafLen;
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      for (let k: number = start; k < end; ++k) {
        const o: number = 3 * k;
        const x: number = leafCoords[o]!;
        const y: number = leafCoords[o + 1]!;
        const z: number = leafCoords[o + 2]!;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      nodeBounds[bo] = minX;
      nodeBounds[bo + 1] = minY;
      nodeBounds[bo + 2] = minZ;
      nodeBounds[bo + 3] = maxX;
      nodeBounds[bo + 4] = maxY;
      nodeBounds[bo + 5] = maxZ;
    } else {
      const lb: number = 6 * nodeLeft[id]!;
      const rb: number = 6 * nodeRight[id]!;
      nodeBounds[bo] =
        nodeBounds[lb]! < nodeBounds[rb]! ? nodeBounds[lb]! : nodeBounds[rb]!;
      nodeBounds[bo + 1] =
        nodeBounds[lb + 1]! < nodeBounds[rb + 1]!
          ? nodeBounds[lb + 1]!
          : nodeBounds[rb + 1]!;
      nodeBounds[bo + 2] =
        nodeBounds[lb + 2]! < nodeBounds[rb + 2]!
          ? nodeBounds[lb + 2]!
          : nodeBounds[rb + 2]!;
      nodeBounds[bo + 3] =
        nodeBounds[lb + 3]! > nodeBounds[rb + 3]!
          ? nodeBounds[lb + 3]!
          : nodeBounds[rb + 3]!;
      nodeBounds[bo + 4] =
        nodeBounds[lb + 4]! > nodeBounds[rb + 4]!
          ? nodeBounds[lb + 4]!
          : nodeBounds[rb + 4]!;
      nodeBounds[bo + 5] =
        nodeBounds[lb + 5]! > nodeBounds[rb + 5]!
          ? nodeBounds[lb + 5]!
          : nodeBounds[rb + 5]!;
    }
  }

  function boxDist2(
    nodeId: number,
    px: number,
    py: number,
    pz: number,
  ): number {
    const bo: number = 6 * nodeId;
    let d2: number = 0;
    const lx: number = nodeBounds[bo]!;
    const hx: number = nodeBounds[bo + 3]!;
    if (px < lx) {
      const dx: number = lx - px;
      d2 += dx * dx;
    } else if (px > hx) {
      const dx: number = px - hx;
      d2 += dx * dx;
    }
    const ly: number = nodeBounds[bo + 1]!;
    const hy: number = nodeBounds[bo + 4]!;
    if (py < ly) {
      const dy: number = ly - py;
      d2 += dy * dy;
    } else if (py > hy) {
      const dy: number = py - hy;
      d2 += dy * dy;
    }
    const lz: number = nodeBounds[bo + 2]!;
    const hz: number = nodeBounds[bo + 5]!;
    if (pz < lz) {
      const dz: number = lz - pz;
      d2 += dz * dz;
    } else if (pz > hz) {
      const dz: number = pz - hz;
      d2 += dz * dz;
    }
    return d2;
  }

  const limit: number = Math.min(32, count - 1);
  const ids: Int32Array = new Int32Array(Math.max(1, limit + 1));
  const distances: Float64Array = new Float64Array(Math.max(1, limit + 1));
  let stackNode: Int32Array = new Int32Array(64);
  let stackBound: Float64Array = new Float64Array(64);

  return (
    point: AutoMovieVector3Tuple,
    row: TRow,
    normal: AutoMovieVector3Tuple,
  ): void => {
    if (count === 0) return;
    distances.fill(Infinity);
    ids.fill(-1);
    // The unused tail already holds sentinels. Grow the sorted prefix by
    // one donor per insertion until the last slot becomes the cutoff.
    let insertionEnd: number = 0;
    const px: number = point[0];
    const py: number = point[1];
    const pz: number = point[2];
    let top: number = 1;
    stackNode[0] = 0;
    stackBound[0] = boxDist2(0, px, py, pz);
    while (top > 0) {
      --top;
      if (stackBound[top]! > distances[limit]!) continue;
      const node: number = stackNode[top]!;
      const leafLen: number = nodeCount[node]!;
      if (leafLen > 0) {
        const end: number = nodeStart[node]! + leafLen;
        for (let k: number = nodeStart[node]!; k < end; ++k) {
          const offset: number = 3 * k;
          const x: number = px - leafCoords[offset]!;
          const y: number = py - leafCoords[offset + 1]!;
          const z: number = pz - leafCoords[offset + 2]!;
          const squared: number = x * x + y * y + z * z;
          const vertex: number = leafSource[k]!;
          const worst: number = distances[limit]!;
          if (squared < worst || (squared === worst && vertex < ids[limit]!)) {
            let at: number = insertionEnd;
            if (insertionEnd < limit) ++insertionEnd;
            while (
              at > 0 &&
              (distances[at - 1]! > squared ||
                (distances[at - 1] === squared && ids[at - 1]! > vertex))
            ) {
              distances[at] = distances[at - 1]!;
              ids[at] = ids[at - 1]!;
              --at;
            }
            distances[at] = squared;
            ids[at] = vertex;
          }
        }
        continue;
      }
      const left: number = nodeLeft[node]!;
      const right: number = nodeRight[node]!;
      const dl: number = boxDist2(left, px, py, pz);
      const dr: number = boxDist2(right, px, py, pz);
      if (top + 2 > stackNode.length) {
        const nextCap: number = stackNode.length * 2;
        const nn: Int32Array = new Int32Array(nextCap);
        nn.set(stackNode);
        stackNode = nn;
        const nb: Float64Array = new Float64Array(nextCap);
        nb.set(stackBound);
        stackBound = nb;
      }
      const worst: number = distances[limit]!;
      if (dl <= dr) {
        if (dr <= worst) {
          stackNode[top] = right;
          stackBound[top] = dr;
          ++top;
        }
        if (dl <= worst) {
          stackNode[top] = left;
          stackBound[top] = dl;
          ++top;
        }
      } else {
        if (dl <= worst) {
          stackNode[top] = left;
          stackBound[top] = dl;
          ++top;
        }
        if (dr <= worst) {
          stackNode[top] = right;
          stackBound[top] = dr;
          ++top;
        }
      }
    }
    // The face binding uses the same squared one-nanometre coincidence test.
    const coincident: boolean = distances[0]! <= 1e-18;
    // A tie across the entire support leaves all donors at the cutoff.
    // Their spatial factors are equal by symmetry. Keep the directional
    // factors even then, and never substitute an opposite-facing row.
    const uniform: boolean = coincident || distances[0] === distances[limit];
    let used: number = uniform ? limit + 1 : limit;
    if (coincident) {
      used = 1;
      while (used < limit + 1 && distances[used]! <= 1e-18) ++used;
    }
    const radius: number = uniform ? 0 : Math.sqrt(distances[limit]!);
    let sum: number = 0;
    for (let i: number = 0; i < used; ++i) {
      let weight: number = affinity(ids[i]!, normal);
      if (!uniform && weight > 0) {
        const ratio: number = Math.sqrt(distances[i]!) / radius;
        const complement: number = 1 - ratio;
        const complement2: number = complement * complement;
        weight *= complement2 * complement2 * (4 * ratio + 1);
      }
      distances[i] = weight;
      sum += weight;
    }
    if (sum === 0) return;
    for (let i: number = 0; i < used; ++i) {
      const weight: number = distances[i]!;
      if (weight > 0) add(row, ids[i]!, weight / sum);
    }
  };
}

const LEAF_LIMIT: number = 8;
