import type { ILoftClearRun } from "./ILoftClearRun";
import type { ILoftCollarVertex } from "./ILoftCollarVertex";
import { leaveLoftFrame } from "./leaveLoftFrame";
import { stitchLoftCollar } from "./stitchLoftCollar";
import { turnLoftFrame } from "./turnLoftFrame";

/**
 * Splice certified clear axial loft grid cores and Euler-optimal (`m + n`)
 * collars into the unreflected dual-contoured mesh after landing and unfolding.
 *
 * Returns `null` if any active clear run fails simple-cycle boundary tracing,
 * monotonic-turn verification, collar stitching, outward 3D orientation, or
 * paired half-edge / single-link validation, so the caller can fall back to
 * ordinary dual contouring with zero stale state.
 */
export function spliceClearLoftRuns(input: {
  readonly runs: readonly ILoftClearRun[];
  readonly faces: readonly (readonly number[])[];
  readonly count: number;
  readonly positions: readonly number[];
  readonly normals: readonly number[];
  readonly owners: readonly number[];
  readonly charts: readonly number[];
  readonly creased: readonly boolean[];
}): {
  readonly keptFaceMask: Uint8Array;
  readonly addedTriangles: Int32Array;
  readonly addedPositions: number[];
  readonly addedNormals: number[];
  readonly addedOwners: number[];
  readonly addedCharts: number[];
  readonly addedReaches: number[];
  readonly discardedVertices: ReadonlySet<number>;
} | null {
  const { runs, faces, count, positions, normals, owners, charts, creased } = input;
  const faceCount: number = faces.length;
  const keptFaceMask: Uint8Array = new Uint8Array(faceCount).fill(1);
  const discardedByRun: Int32Array = new Int32Array(faceCount).fill(-1);

  for (let rIdx: number = 0; rIdx < runs.length; ++rIdx) {
    const run: ILoftClearRun = runs[rIdx]!;
    let discardedHere: number = 0;
    for (let f: number = 0; f < faceCount; ++f) {
      if (keptFaceMask[f] === 0) continue;
      const face: readonly number[] = faces[f]!;
      let allRunOwner: boolean = true;
      let stationSum: number = 0;
      for (let k: number = 0; k < face.length; ++k) {
        const v: number = face[k]!;
        if (v >= count || owners[v] !== run.owner) {
          allRunOwner = false;
          break;
        }
        stationSum += charts[2 * v]!;
      }
      if (!allRunOwner) continue;
      const meanStation: number = stationSum / face.length;
      if (meanStation > run.lowerCutStation && meanStation < run.upperCutStation) {
        keptFaceMask[f] = 0;
        discardedByRun[f] = rIdx;
        ++discardedHere;
      }
    }
    if (discardedHere === 0) return null;
  }

  // Collect directed half-edges of all kept DC faces for exact boundary identification.
  const keptEdgeCount: Map<number, number> = new Map();
  const edgeKey = (a: number, b: number, stride: number): number => a * stride + b;
  const stride: number = count + 1;
  for (let f: number = 0; f < faceCount; ++f) {
    if (keptFaceMask[f] === 0) continue;
    const face: readonly number[] = faces[f]!;
    const len: number = face.length;
    for (let k: number = 0; k < len; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % len]!;
      if (a < count && b < count) {
        const key: number = edgeKey(a, b, stride);
        keptEdgeCount.set(key, (keptEdgeCount.get(key) ?? 0) + 1);
      }
    }
  }

  // Track vertices touched by kept DC faces so purely interior discarded DC vertices are retired cleanly.
  const keptVertexUsed: Uint8Array = new Uint8Array(count);
  for (let f: number = 0; f < faceCount; ++f) {
    if (keptFaceMask[f] === 0) continue;
    const face: readonly number[] = faces[f]!;
    for (let k: number = 0; k < face.length; ++k) {
      const v: number = face[k]!;
      if (v < count) keptVertexUsed[v] = 1;
    }
  }
  const discardedVertices: Set<number> = new Set();
  for (let f: number = 0; f < faceCount; ++f) {
    if (keptFaceMask[f] !== 0) continue;
    const face: readonly number[] = faces[f]!;
    for (let k: number = 0; k < face.length; ++k) {
      const v: number = face[k]!;
      if (v < count && keptVertexUsed[v] === 0) discardedVertices.add(v);
    }
  }

  // Build combined position/normal arrays so `stitchLoftCollar` can read both DC and new grid vertices.
  const allPositions: number[] = positions.slice(0, 3 * count);
  const allNormals: number[] = normals.slice(0, 3 * count);
  const addedPositions: number[] = [];
  const addedNormals: number[] = [];
  const addedOwners: number[] = [];
  const addedCharts: number[] = [];
  const addedReaches: number[] = [];
  const addedTrisList: number[] = [];
  let nextVertexId: number = count;

  for (let rIdx: number = 0; rIdx < runs.length; ++rIdx) {
    const run: ILoftClearRun = runs[rIdx]!;
    const midCut: number = 0.5 * (run.lowerCutStation + run.upperCutStation);
    const lowerEdges: [number, number][] = [];
    const upperEdges: [number, number][] = [];
    const seenBoundary: Set<number> = new Set();

    // Every discarded edge (b -> a) whose twin (a -> b) belongs to a kept face forms the cut boundary.
    for (let f: number = 0; f < faceCount; ++f) {
      if (discardedByRun[f] !== rIdx) continue;
      const face: readonly number[] = faces[f]!;
      const len: number = face.length;
      for (let k: number = 0; k < len; ++k) {
        const b: number = face[k]!;
        const a: number = face[(k + 1) % len]!;
        const twinKey: number = edgeKey(a, b, stride);
        const keptCount: number = keptEdgeCount.get(twinKey) ?? 0;
        if (keptCount === 0) continue;
        if (keptCount !== 1) return null;
        if (seenBoundary.has(twinKey)) return null;
        seenBoundary.add(twinKey);
        if (
          a >= count ||
          b >= count ||
          owners[a] !== run.owner ||
          owners[b] !== run.owner ||
          creased[a] ||
          creased[b]
        ) {
          return null;
        }
        const edgeStation: number = 0.5 * (charts[2 * a]! + charts[2 * b]!);
        if (edgeStation < midCut) lowerEdges.push([a, b]);
        else upperEdges.push([a, b]);
      }
    }

    const lowerCycle: number[] | null = traceSimpleCycle(lowerEdges);
    const upperCycle: number[] | null = traceSimpleCycle(upperEdges);
    if (lowerCycle === null || upperCycle === null) return null;

    // Verify every boundary vertex stays strictly outside the grid core's station span.
    for (let k: number = 0; k < lowerCycle.length; ++k) {
      if (!(charts[2 * lowerCycle[k]!]! < run.coreStationMin)) return null;
    }
    for (let k: number = 0; k < upperCycle.length; ++k) {
      if (!(charts[2 * upperCycle[k]!]! > run.coreStationMax)) return null;
    }

    const lowerDir: 1 | -1 | 0 = cycleTurnDirection(lowerCycle, charts);
    const upperDir: 1 | -1 | 0 = cycleTurnDirection(upperCycle, charts);
    if (lowerDir === 0 || upperDir === 0) return null;

    // Kept DC lower boundary runs in `lowerCycle` order; collar lower boundary must oppose it.
    const lowerReverseWinding: boolean = lowerDir === 1;
    const upperReverseWinding: boolean = upperDir === -1;
    if (lowerReverseWinding !== upperReverseWinding) return null;
    const reverseWinding: boolean = lowerReverseWinding;

    const lowerOrdered: readonly number[] =
      lowerDir === 1 ? lowerCycle : [...lowerCycle].reverse();
    const upperOrdered: readonly number[] =
      upperDir === 1 ? upperCycle : [...upperCycle].reverse();

    const lowerCollarVerts: ILoftCollarVertex[] = lowerOrdered.map((id) => ({
      id,
      turn: charts[2 * id + 1]!,
      station: charts[2 * id]!,
    }));
    const upperCollarVerts: ILoftCollarVertex[] = upperOrdered.map((id) => ({
      id,
      turn: charts[2 * id + 1]!,
      station: charts[2 * id]!,
    }));

    // Materialize the direct grid core `[rCoreStart .. rCoreEnd]` into world coordinates.
    const { solid, frame } = run.part;
    const coreRingCount: number = run.rCoreEnd - run.rCoreStart + 1;
    const wide: number = run.wide;
    const gridBaseId: number = nextVertexId;
    const gridReach: number = 2 * solid.detail;
    for (let ri: number = 0; ri < coreRingCount; ++ri) {
      const r: number = run.rCoreStart + ri;
      const sampleBase: number = run.first + r * wide;
      for (let c: number = 0; c < wide; ++c) {
        const sv: number = sampleBase + c;
        const so: number = 3 * sv;
        const [wx, wy, wz] = leaveLoftFrame(
          frame,
          solid.positions[so]!,
          solid.positions[so + 1]!,
          solid.positions[so + 2]!,
        );
        const [nx, ny, nz] = turnLoftFrame(
          frame,
          solid.normals[so]!,
          solid.normals[so + 1]!,
          solid.normals[so + 2]!,
        );
        allPositions.push(wx, wy, wz);
        allNormals.push(nx, ny, nz);
        addedPositions.push(wx, wy, wz);
        addedNormals.push(nx, ny, nz);
        addedOwners.push(run.owner);
        addedCharts.push(solid.charts[2 * sv]!, solid.charts[2 * sv + 1]!);
        addedReaches.push(gridReach);
        ++nextVertexId;
      }
    }

    const gridBottomVerts: ILoftCollarVertex[] = Array.from({ length: wide }, (_, c) => {
      const sv: number = run.first + run.rCoreStart * wide + c;
      return {
        id: gridBaseId + c,
        turn: solid.charts[2 * sv + 1]!,
        station: solid.charts[2 * sv]!,
      };
    });
    const gridTopBaseId: number = gridBaseId + (coreRingCount - 1) * wide;
    const gridTopVerts: ILoftCollarVertex[] = Array.from({ length: wide }, (_, c) => {
      const sv: number = run.first + run.rCoreEnd * wide + c;
      return {
        id: gridTopBaseId + c,
        turn: solid.charts[2 * sv + 1]!,
        station: solid.charts[2 * sv]!,
      };
    });

    const lowerStrip: Int32Array | null = stitchLoftCollar(
      lowerCollarVerts,
      gridBottomVerts,
      allPositions,
      allNormals,
      reverseWinding,
    );
    if (lowerStrip === null) return null;

    const upperStrip: Int32Array | null = stitchLoftCollar(
      gridTopVerts,
      upperCollarVerts,
      allPositions,
      allNormals,
      reverseWinding,
    );
    if (upperStrip === null) return null;

    // Emit lower collar, grid core quads, and upper collar triangles.
    for (let k: number = 0; k < lowerStrip.length; ++k) addedTrisList.push(lowerStrip[k]!);
    for (let ri: number = 0; ri < coreRingCount - 1; ++ri) {
      const rowA: number = gridBaseId + ri * wide;
      const rowB: number = gridBaseId + (ri + 1) * wide;
      for (let c: number = 0; c < wide; ++c) {
        const cn: number = (c + 1) % wide;
        const a0: number = rowA + c;
        const a1: number = rowA + cn;
        const b0: number = rowB + c;
        const b1: number = rowB + cn;
        if (!reverseWinding) {
          if (
            !isOutwardTri(allPositions, allNormals, a0, a1, b1) ||
            !isOutwardTri(allPositions, allNormals, a0, b1, b0)
          ) {
            return null;
          }
          addedTrisList.push(a0, a1, b1, a0, b1, b0);
        } else {
          if (
            !isOutwardTri(allPositions, allNormals, a0, b1, a1) ||
            !isOutwardTri(allPositions, allNormals, a0, b0, b1)
          ) {
            return null;
          }
          addedTrisList.push(a0, b1, a1, a0, b0, b1);
        }
      }
    }
    for (let k: number = 0; k < upperStrip.length; ++k) addedTrisList.push(upperStrip[k]!);
  }

  return {
    keptFaceMask,
    addedTriangles: Int32Array.from(addedTrisList),
    addedPositions,
    addedNormals,
    addedOwners,
    addedCharts,
    addedReaches,
    discardedVertices,
  };
}

function traceSimpleCycle(edges: readonly [number, number][]): number[] | null {
  if (edges.length < 3) return null;
  const nextByStart: Map<number, number> = new Map();
  const inDegree: Map<number, number> = new Map();
  for (let i: number = 0; i < edges.length; ++i) {
    const [a, b] = edges[i]!;
    if (a === b || nextByStart.has(a)) return null;
    nextByStart.set(a, b);
    const deg: number = (inDegree.get(b) ?? 0) + 1;
    if (deg > 1) return null;
    inDegree.set(b, deg);
  }
  const start: number = edges[0]![0];
  const cycle: number[] = [];
  let cur: number = start;
  for (let step: number = 0; step < edges.length; ++step) {
    cycle.push(cur);
    const next: number | undefined = nextByStart.get(cur);
    if (next === undefined) return null;
    cur = next;
    if (cur === start && step + 1 < edges.length) return null;
  }
  return cur === start ? cycle : null;
}

function cycleTurnDirection(
  cycle: readonly number[],
  charts: readonly number[],
): 1 | -1 | 0 {
  const len: number = cycle.length;
  let totalDelta: number = 0;
  let dir: 1 | -1 | 0 = 0;
  for (let i: number = 0; i < len; ++i) {
    const t0: number = charts[2 * cycle[i]! + 1]!;
    const t1: number = charts[2 * cycle[(i + 1) % len]! + 1]!;
    let delta: number = t1 - t0;
    if (delta <= -0.5) delta += 1;
    else if (delta > 0.5) delta -= 1;
    if (delta === 0) return 0;
    const stepDir: 1 | -1 = delta > 0 ? 1 : -1;
    if (dir === 0) dir = stepDir;
    else if (dir !== stepDir) return 0;
    totalDelta += delta;
  }
  if (Math.abs(Math.abs(totalDelta) - 1) > 1e-6) return 0;
  return dir;
}

function isOutwardTri(
  positions: readonly number[],
  normals: readonly number[],
  a: number,
  b: number,
  c: number,
): boolean {
  const oa: number = 3 * a;
  const ob: number = 3 * b;
  const oc: number = 3 * c;
  const ux: number = positions[ob]! - positions[oa]!;
  const uy: number = positions[ob + 1]! - positions[oa + 1]!;
  const uz: number = positions[ob + 2]! - positions[oa + 2]!;
  const vx: number = positions[oc]! - positions[oa]!;
  const vy: number = positions[oc + 1]! - positions[oa + 1]!;
  const vz: number = positions[oc + 2]! - positions[oa + 2]!;
  const cx: number = uy * vz - uz * vy;
  const cy: number = uz * vx - ux * vz;
  const cz: number = ux * vy - uy * vx;
  if (!(cx * cx + cy * cy + cz * cz > 0)) return false;
  return (
    cx * (normals[oa]! + normals[ob]! + normals[oc]!) +
      cy * (normals[oa + 1]! + normals[ob + 1]! + normals[oc + 1]!) +
      cz * (normals[oa + 2]! + normals[ob + 2]! + normals[oc + 2]!) >
    0
  );
}
