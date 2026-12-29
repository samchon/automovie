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
  readonly accounting?: {
    collarProbesFailed: number;
    facesDiscarded: number;
  };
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
  const { runs, faces, count, positions, normals, owners, charts, accounting } = input;
  const faceCount: number = faces.length;
  const keptFaceMask: Uint8Array = new Uint8Array(faceCount).fill(1);
  let facesDiscarded: number = 0;

  for (let rIdx: number = 0; rIdx < runs.length; ++rIdx) {
    const run: ILoftClearRun = runs[rIdx]!;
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
        ++facesDiscarded;
      }
    }
  }
  if (accounting !== undefined) accounting.facesDiscarded += facesDiscarded;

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

  const discardKeptFace = (f: number): void => {
    keptFaceMask[f] = 0;
    ++facesDiscarded;
    if (accounting !== undefined) ++accounting.facesDiscarded;
    const face: readonly number[] = faces[f]!;
    const len: number = face.length;
    for (let k: number = 0; k < len; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % len]!;
      if (a < count && b < count) {
        const key: number = edgeKey(a, b, stride);
        const nextCount: number = (keptEdgeCount.get(key) ?? 0) - 1;
        if (nextCount <= 0) keptEdgeCount.delete(key);
        else keptEdgeCount.set(key, nextCount);
      }
    }
  };

  const canPeelFace = (
    f: number,
    run: ILoftClearRun,
    minClearSt: number,
    maxClearSt: number,
  ): boolean => {
    if (keptFaceMask[f] === 0) return false;
    const face: readonly number[] = faces[f]!;
    for (let k: number = 0; k < face.length; ++k) {
      const v: number = face[k]!;
      if (v >= count || owners[v] !== run.owner) return false;
      const st: number = charts[2 * v]!;
      if (!(st > minClearSt && st < maxClearSt)) return false;
    }
    return true;
  };

  const extractRunBoundaries = (
    run: ILoftClearRun,
    minClearSt: number,
    maxClearSt: number,
    candidateFaces: readonly number[],
  ): {
    readonly lowerEdges: [number, number][];
    readonly upperEdges: [number, number][];
    readonly edgeToKeptFace: Map<number, number>;
  } | null => {
    const midCut: number = 0.5 * (run.lowerCutStation + run.upperCutStation);
    const lowerEdges: [number, number][] = [];
    const upperEdges: [number, number][] = [];
    const edgeToKeptFace: Map<number, number> = new Map();
    const seenBoundary: Set<number> = new Set();

    // Every directed half-edge `(a -> b)` of a kept face inside the run's clear
    // station span whose opposite twin `(b -> a)` has zero kept faces forms the
    // exact topological boundary, whether the missing side was discarded or skipped in DC.
    for (let ci: number = 0; ci < candidateFaces.length; ++ci) {
      const f: number = candidateFaces[ci]!;
      if (keptFaceMask[f] === 0) continue;
      const face: readonly number[] = faces[f]!;
      const len: number = face.length;
      for (let k: number = 0; k < len; ++k) {
        const a: number = face[k]!;
        const b: number = face[(k + 1) % len]!;
        if (a >= count || b >= count) continue;
        if (owners[a] !== run.owner || owners[b] !== run.owner) continue;
        const twinKey: number = edgeKey(b, a, stride);
        if ((keptEdgeCount.get(twinKey) ?? 0) !== 0) continue;
        const edgeStation: number = 0.5 * (charts[2 * a]! + charts[2 * b]!);
        if (edgeStation < minClearSt || edgeStation > maxClearSt) continue;
        const key: number = edgeKey(a, b, stride);
        if ((keptEdgeCount.get(key) ?? 0) !== 1) return null;
        if (seenBoundary.has(key)) return null;
        seenBoundary.add(key);
        edgeToKeptFace.set(key, f);
        if (edgeStation < midCut) lowerEdges.push([a, b]);
        else upperEdges.push([a, b]);
      }
    }
    return { lowerEdges, upperEdges, edgeToKeptFace };
  };

  // Peel bowtie vertices, contractible islands, and tilted-grid staircase teeth
  // on each active clear run until both collar boundaries are simple monotone cycles.
  const runCycles: {
    readonly lowerCycle: number[];
    readonly upperCycle: number[];
    readonly lowerDir: 1 | -1;
    readonly upperDir: 1 | -1;
  }[] = [];
  for (let rIdx: number = 0; rIdx < runs.length; ++rIdx) {
    const run: ILoftClearRun = runs[rIdx]!;
    const solidCharts: Float64Array = run.part.solid.charts;
    const minClearSt: number = solidCharts[2 * (run.first + run.rStart * run.wide)]!;
    const maxClearSt: number = solidCharts[2 * (run.first + run.rEnd * run.wide)]!;
    // Pre-collect kept faces touching `run.owner` in `[minClearSt, maxClearSt]` ONCE
    // so iterative boundary peeling never rescans the entire mesh (`O(maxPeels * faceCount)`).
    const candidateFaces: number[] = [];
    for (let f: number = 0; f < faceCount; ++f) {
      if (keptFaceMask[f] === 0) continue;
      const face: readonly number[] = faces[f]!;
      let touchesRun: boolean = false;
      for (let k: number = 0; k < face.length; ++k) {
        const a: number = face[k]!;
        const b: number = face[(k + 1) % face.length]!;
        if (a < count && b < count && owners[a] === run.owner && owners[b] === run.owner) {
          const edgeStation: number = 0.5 * (charts[2 * a]! + charts[2 * b]!);
          if (edgeStation >= minClearSt && edgeStation <= maxClearSt) {
            touchesRun = true;
            break;
          }
        }
      }
      if (touchesRun) candidateFaces.push(f);
    }
    const maxPeels: number = Math.max(32, 4 * run.wide);
    let settled: {
      readonly lowerCycle: number[];
      readonly upperCycle: number[];
      readonly lowerDir: 1 | -1;
      readonly upperDir: 1 | -1;
    } | null = null;

    for (let peel: number = 0; peel <= maxPeels; ++peel) {
      const extracted = extractRunBoundaries(run, minClearSt, maxClearSt, candidateFaces);
      if (extracted === null) return null;
      const { lowerEdges, upperEdges, edgeToKeptFace } = extracted;

      const lowerCycle: number[] | null = traceSimpleCycle(lowerEdges);
      const upperCycle: number[] | null = traceSimpleCycle(upperEdges);
      const lowerDir: 1 | -1 | 0 =
        lowerCycle !== null ? cycleTurnDirection(lowerCycle, charts) : 0;
      const upperDir: 1 | -1 | 0 =
        upperCycle !== null ? cycleTurnDirection(upperCycle, charts) : 0;

      if (
        lowerCycle !== null &&
        upperCycle !== null &&
        lowerDir !== 0 &&
        upperDir !== 0
      ) {
        settled = { lowerCycle, upperCycle, lowerDir, upperDir };
        break;
      }
      if (peel === maxPeels) return null;

      // Choose candidate faces to peel on whichever side failed simple-cycle or monotone-turn.
      const toPeel: Set<number> = new Set();
      const collectPeels = (
        edges: readonly [number, number][],
        cycle: number[] | null,
      ): void => {
        if (cycle === null) {
          // 1. Peel faces incident to any bowtie/pinch vertex (inDeg > 1 or outDeg > 1).
          const outEdges: Map<number, [number, number][]> = new Map();
          const inCount: Map<number, number> = new Map();
          for (let i: number = 0; i < edges.length; ++i) {
            const e = edges[i]!;
            const list = outEdges.get(e[0]);
            if (list) list.push(e);
            else outEdges.set(e[0], [e]);
            inCount.set(e[1], (inCount.get(e[1]) ?? 0) + 1);
          }
          for (const [v, list] of outEdges) {
            if (list.length > 1 || (inCount.get(v) ?? 0) > 1) {
              for (let i: number = 0; i < list.length; ++i) {
                const f: number | undefined = edgeToKeptFace.get(
                  edgeKey(list[i]![0], list[i]![1], stride),
                );
                if (f !== undefined && canPeelFace(f, run, minClearSt, maxClearSt)) {
                  toPeel.add(f);
                }
              }
            }
          }
          if (toPeel.size > 0) return;
          // 2. Multiple disjoint cycles: peel any contractible island (`|winding| < 0.5`).
          const visited: Set<number> = new Set();
          for (let i: number = 0; i < edges.length; ++i) {
            const start: number = edges[i]![0];
            if (visited.has(start)) continue;
            const comp: [number, number][] = [];
            let cur: number = start;
            let guard: number = 0;
            while (!visited.has(cur) && guard++ <= edges.length) {
              visited.add(cur);
              const list = outEdges.get(cur);
              if (!list || list.length !== 1) break;
              const e = list[0]!;
              comp.push(e);
              cur = e[1];
            }
            let totalDelta: number = 0;
            for (let k: number = 0; k < comp.length; ++k) {
              let delta: number =
                charts[2 * comp[k]![1] + 1]! - charts[2 * comp[k]![0] + 1]!;
              if (delta <= -0.5) delta += 1;
              else if (delta > 0.5) delta -= 1;
              totalDelta += delta;
            }
            if (Math.abs(totalDelta) < 0.5) {
              for (let k: number = 0; k < comp.length; ++k) {
                const f: number | undefined = edgeToKeptFace.get(
                  edgeKey(comp[k]![0], comp[k]![1], stride),
                );
                if (f !== undefined && canPeelFace(f, run, minClearSt, maxClearSt)) {
                  toPeel.add(f);
                }
              }
            }
          }
          return;
        }
        // Simple cycle failed monotone-turn: compute dominant turn winding and peel
        // every staircase face whose boundary edge opposes or stalls the dominant direction.
        let totalDelta: number = 0;
        const deltas: number[] = new Array<number>(cycle.length);
        for (let k: number = 0; k < cycle.length; ++k) {
          const a: number = cycle[k]!;
          const b: number = cycle[(k + 1) % cycle.length]!;
          let delta: number = charts[2 * b + 1]! - charts[2 * a + 1]!;
          if (delta <= -0.5) delta += 1;
          else if (delta > 0.5) delta -= 1;
          deltas[k] = delta;
          totalDelta += delta;
        }
        if (Math.abs(Math.abs(totalDelta) - 1) > 1e-6) return;
        const wantDir: 1 | -1 = totalDelta > 0 ? 1 : -1;
        for (let k: number = 0; k < cycle.length; ++k) {
          if (deltas[k]! * wantDir > 0) continue;
          const a: number = cycle[k]!;
          const b: number = cycle[(k + 1) % cycle.length]!;
          const f: number | undefined = edgeToKeptFace.get(edgeKey(a, b, stride));
          if (f !== undefined && canPeelFace(f, run, minClearSt, maxClearSt)) {
            toPeel.add(f);
          }
        }
      };

      if (lowerCycle === null || lowerDir === 0) collectPeels(lowerEdges, lowerCycle);
      if (upperCycle === null || upperDir === 0) collectPeels(upperEdges, upperCycle);
      if (toPeel.size === 0) return null;
      for (const f of toPeel) discardKeptFace(f);
    }
    if (settled === null) return null;
    runCycles.push(settled);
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
    const { lowerCycle, upperCycle, lowerDir, upperDir } = runCycles[rIdx]!;

    let maxLowerSt: number = -Infinity;
    for (let k: number = 0; k < lowerCycle.length; ++k) {
      const st: number = charts[2 * lowerCycle[k]!]!;
      if (st > maxLowerSt) maxLowerSt = st;
    }
    let minUpperSt: number = Infinity;
    for (let k: number = 0; k < upperCycle.length; ++k) {
      const st: number = charts[2 * upperCycle[k]!]!;
      if (st < minUpperSt) minUpperSt = st;
    }
    if (!(maxLowerSt < minUpperSt)) return null;

    // Materialize candidate rings across `[minCoreStart .. maxCoreEnd]` and choose the
    // tightest certified `[effCoreStart .. effCoreEnd]` whose lower and upper collars both
    // satisfy strict 2D visibility and outward 3D orientation (absorbing tilted DC waves).
    const { solid, frame } = run.part;
    const wide: number = run.wide;
    const ringSt = (r: number): number => solid.charts[2 * (run.first + r * wide)]!;
    let minCoreStart: number = run.rStart + 1;
    while (minCoreStart <= run.rEnd - 1 && !(ringSt(minCoreStart) > maxLowerSt)) {
      ++minCoreStart;
    }
    let maxCoreEnd: number = run.rEnd - 1;
    while (maxCoreEnd >= minCoreStart && !(ringSt(maxCoreEnd) < minUpperSt)) {
      --maxCoreEnd;
    }
    if (minCoreStart > maxCoreEnd) return null;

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

    // Probe candidate lower/upper boundary rings using temporary IDs at `allPositions.length / 3`
    // before committing only the surviving `[effCoreStart .. effCoreEnd]` core vertices.
    const probeRing = (
      r: number,
      target: "lower" | "upper",
    ): Int32Array | null => {
      const probeBase: number = allPositions.length / 3;
      const sampleBase: number = run.first + r * wide;
      const ringVerts: ILoftCollarVertex[] = new Array<ILoftCollarVertex>(wide);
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
        ringVerts[c] = {
          id: probeBase + c,
          turn: solid.charts[2 * sv + 1]!,
          station: solid.charts[2 * sv]!,
        };
      }
      const strip: Int32Array | null =
        target === "lower"
          ? stitchLoftCollar(lowerCollarVerts, ringVerts, allPositions, allNormals, reverseWinding)
          : stitchLoftCollar(ringVerts, upperCollarVerts, allPositions, allNormals, reverseWinding);
      allPositions.length = 3 * probeBase;
      allNormals.length = 3 * probeBase;
      return strip;
    };

    let effCoreStart: number = minCoreStart;
    while (effCoreStart <= maxCoreEnd && probeRing(effCoreStart, "lower") === null) {
      if (accounting !== undefined) ++accounting.collarProbesFailed;
      ++effCoreStart;
    }
    if (effCoreStart > maxCoreEnd) return null;

    let effCoreEnd: number = maxCoreEnd;
    while (effCoreEnd >= effCoreStart && probeRing(effCoreEnd, "upper") === null) {
      if (accounting !== undefined) ++accounting.collarProbesFailed;
      --effCoreEnd;
    }
    if (effCoreEnd < effCoreStart) return null;

    // Materialize the direct grid core `[effCoreStart .. effCoreEnd]` into world coordinates.
    const coreRingCount: number = effCoreEnd - effCoreStart + 1;
    const gridBaseId: number = nextVertexId;
    const gridReach: number = 2 * solid.detail;
    for (let ri: number = 0; ri < coreRingCount; ++ri) {
      const r: number = effCoreStart + ri;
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
      const sv: number = run.first + effCoreStart * wide + c;
      return {
        id: gridBaseId + c,
        turn: solid.charts[2 * sv + 1]!,
        station: solid.charts[2 * sv]!,
      };
    });
    const gridTopBaseId: number = gridBaseId + (coreRingCount - 1) * wide;
    const gridTopVerts: ILoftCollarVertex[] = Array.from({ length: wide }, (_, c) => {
      const sv: number = run.first + effCoreEnd * wide + c;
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
