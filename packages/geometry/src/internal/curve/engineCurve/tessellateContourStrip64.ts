import { type AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieObservation } from "../../../geometry/curve/IAutoMovieObservation";
import { AutoMovieGeometryContourLoftCurves64 } from "../../../geometry/loft/AutoMovieGeometryContourLoftCurves64";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import type { IBinaryMinHeap } from "../../priority-queue/IBinaryMinHeap";
import { createBinaryMinHeap } from "../../priority-queue/createBinaryMinHeap";
import type { IContourEdgeRowsUse } from "./IContourEdgeRowsUse";
import type { IContourEdgeUse } from "./IContourEdgeUse";
import { prepareContourWalk64 } from "./prepareContourWalk64";

/** Compute triangle area directly from scalar coordinates without tuple allocations. */
function triangleArea(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
): number {
  const px: number = p[0],
    py: number = p[1],
    pz: number = p[2];
  let ux: number = q[0] - px,
    uy: number = q[1] - py,
    uz: number = q[2] - pz;
  let vx: number = r[0] - px,
    vy: number = r[1] - py,
    vz: number = r[2] - pz;
  const maxEdge: number = Math.max(
    Math.abs(ux),
    Math.abs(uy),
    Math.abs(uz),
    Math.abs(vx),
    Math.abs(vy),
    Math.abs(vz),
  );
  if (maxEdge > 1e150 || (maxEdge > 0 && maxEdge < 1e-150)) {
    const inv: number = 1 / maxEdge;
    ux *= inv;
    uy *= inv;
    uz *= inv;
    vx *= inv;
    vy *= inv;
    vz *= inv;
    return (
      (hypotBinary64(
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx,
      ) *
        (maxEdge / 2)) *
      maxEdge
    );
  }
  return (
    hypotBinary64(
      uy * vz - uz * vy,
      uz * vx - ux * vz,
      ux * vy - uy * vx,
    ) / 2
  );
}

/** Emit a periodic triangle strip between two area-spanning walks. */
export function tessellateContourStrip64(
  rawA: AutoMovieVector3Tuple[],
  rawB: AutoMovieVector3Tuple[],
  emit: (
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    c: AutoMovieVector3Tuple,
  ) => void,
  identity?: (point: AutoMovieVector3Tuple) => string | undefined,
  observe?: (observation: IAutoMovieObservation) => void,
  maxSolves?: number,
): void {
  // One solve per state of the four-state grid bounds the search in the
  // size of its DP table. A slit can require multiple successive exclusions
  // of the same tile in different paths. Exhaustion proves no impossibility.
  const limit = maxSolves ?? 4 * (rawA.length + 1) * (rawB.length + 1);
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("A contour search needs a positive integer solve limit.");
  let dpCalls: number = 0,
    expandedConflicts: number = 0,
    peakQueue: number = 0;
  const diagnostics: Set<string> = new Set();
  if (
    !AutoMovieGeometryContourLoftCurves64.hasArea(rawA) ||
    !AutoMovieGeometryContourLoftCurves64.hasArea(rawB)
  )
    throw new Error("A contour strip needs two area-spanning boundaries");
  const a: AutoMovieVector3Tuple[] =
    AutoMovieGeometryContourLoftCurves64.exterior(rawA);
  const a0: AutoMovieVector3Tuple = a[0]!;
  let offset: number = 0;
  let best: number = Infinity;
  for (let i: number = 0; i < rawB.length; ++i) {
    const p: AutoMovieVector3Tuple = rawB[i]!;
    const d: number = hypotBinary64(
      p[0] - a0[0],
      p[1] - a0[1],
      p[2] - a0[2],
    );
    if (d < best) {
      best = d;
      offset = i;
    }
  }
  const b: AutoMovieVector3Tuple[] = [
    ...rawB.slice(offset),
    ...rawB.slice(0, offset),
  ];
  const n: number = a.length;
  const m: number = b.length;
  const stride: number = m + 1;
  const areas: Float64Array = new Float64Array((n + 1) * stride * 2).fill(
    Infinity,
  );
  for (let i: number = 0; i <= n; i++) {
    const ai: AutoMovieVector3Tuple = a[i === n ? 0 : i]!;
    const aiNext: AutoMovieVector3Tuple = a[i + 1 === n ? 0 : i + 1]!;
    const rowBase: number = i * stride;
    for (let j: number = 0; j <= m; j++) {
      const bj: AutoMovieVector3Tuple = b[j === m ? 0 : j]!;
      const cell2: number = (rowBase + j) * 2;
      if (i < n) {
        const value: number = triangleArea(ai, aiNext, bj);
        if (value >= 0) areas[cell2] = value;
      }
      if (j < m) {
        const bjNext: AutoMovieVector3Tuple = b[j + 1 === m ? 0 : j + 1]!;
        const value: number = triangleArea(ai, bjNext, bj);
        if (value >= 0) areas[cell2 + 1] = value;
      }
    }
  }
  interface Path {
    tiles: [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][];
    steps: number[];
    forbidden: number[];
    score: number;
    serial: number;
  }
  let serial: number = 0;
  const walk: ReturnType<typeof prepareContourWalk64> = prepareContourWalk64(
    n,
    m,
    (step: number): number => areas[step]!,
  );
  function solve(forbidden: number[]): Path | undefined {
    dpCalls++;
    const found: ReturnType<typeof walk> = walk(forbidden);
    if (found === undefined) return undefined;
    const stepList: number[] = found.steps;
    const tiles: Path["tiles"] = new Array(stepList.length);
    for (let k: number = 0; k < stepList.length; ++k) {
      const step: number = stepList[k]!;
      const cell: number = step >> 1;
      const i: number = Math.floor(cell / stride);
      const j: number = cell - i * stride;
      tiles[k] =
        (step & 1) === 0
          ? [a[i]!, a[i + 1 === n ? 0 : i + 1]!, b[j === m ? 0 : j]!]
          : [a[i === n ? 0 : i]!, b[j + 1 === m ? 0 : j + 1]!, b[j]!];
    }
    return { ...found, tiles, forbidden, serial: serial++ };
  }
  // Cache resolved node IDs by point reference so identity() is called at most
  // once per distinct point object across boundary checks and conflict rounds.
  const pointToId: Map<AutoMovieVector3Tuple, number> = new Map();
  const nodes: Map<string | AutoMovieVector3Tuple, number> = new Map();
  const representatives: AutoMovieVector3Tuple[] = [];
  function node(p: AutoMovieVector3Tuple): number {
    const cached: number | undefined = pointToId.get(p);
    if (cached !== undefined) return cached;
    const key: string | AutoMovieVector3Tuple | undefined =
      identity === undefined ? p : identity(p);
    if (key === undefined)
      throw new Error("A contour tile lacks its declared sheet identity");
    let id: number | undefined = nodes.get(key);
    if (id === undefined) {
      id = representatives.length;
      nodes.set(key, id);
      representatives.push(p);
    } else {
      const previous: AutoMovieVector3Tuple = representatives[id]!;
      if (previous[0] !== p[0] || previous[1] !== p[1] || previous[2] !== p[2])
        throw new Error(
          "One contour sheet identity has conflicting physical points",
        );
    }
    pointToId.set(p, id);
    return id;
  }

  // Pre-assign IDs for all ring points so node count is known and edge keys pack as integers.
  const aIds: Int32Array = new Int32Array(n);
  for (let k: number = 0; k < n; ++k) aIds[k] = node(a[k]!);
  const bIds: Int32Array = new Int32Array(m);
  for (let k: number = 0; k < m; ++k) bIds[k] = node(b[k]!);
  const edgeStride: number = representatives.length + 1;
  function edgeKey(p: number, q: number): number {
    return p < q ? p * edgeStride + q : q * edgeStride + p;
  }

  const boundaries: Map<number, IContourEdgeUse> = new Map();
  const boundaryProblems: string[] = [];
  function recordRingBoundary(
    ring: AutoMovieVector3Tuple[],
    ringIds: Int32Array,
    orientation: number,
  ): void {
    const len: number = ring.length;
    for (let k: number = 0; k < len; ++k) {
      const nextIdx: number = k + 1 === len ? 0 : k + 1;
      const p: AutoMovieVector3Tuple = ring[k]!;
      const next: AutoMovieVector3Tuple = ring[nextIdx]!;
      const u: number = ringIds[k]!;
      const v: number = ringIds[nextIdx]!;
      if (p[0] === next[0] && p[1] === next[1] && p[2] === next[2])
        boundaryProblems.push(
          "The supplied contour walk has a zero-length physical edge; distinct sheet identities remain separate",
        );
      if (u === v) continue;
      const key: number = edgeKey(u, v);
      let edge: IContourEdgeUse | undefined = boundaries.get(key);
      if (edge === undefined) {
        edge = { uses: 0, orientation: 0 };
        boundaries.set(key, edge);
      }
      edge.uses++;
      edge.orientation += orientation * (u < v ? 1 : -1);
    }
  }
  recordRingBoundary(a, aIds, 1);
  recordRingBoundary(b, bIds, -1);

  const boundaryVertices: Set<number> = new Set();
  for (const [key, boundary] of boundaries) {
    if (
      boundary.uses !== 1 &&
      !(boundary.uses === 2 && boundary.orientation === 0)
    )
      boundaryProblems.push(
        "The supplied contour walk has unqualified boundary incidence",
      );
    if (boundary.uses === 1) {
      const lo: number = Math.floor(key / edgeStride);
      const hi: number = key - lo * edgeStride;
      boundaryVertices.add(lo);
      boundaryVertices.add(hi);
    }
  }
  let conflict: number[] = [];
  function admit(path: Path): void {
    const tiles: Path["tiles"] = path.tiles;
    const steps: number[] = path.steps;
    const tileCount: number = tiles.length;
    function fail(rows: number[], reason: string): never {
      const set: Set<number> = new Set();
      for (let k: number = 0; k < rows.length; ++k) set.add(steps[rows[k]!]!);
      conflict = [...set].sort((x: number, y: number): number => x - y);
      throw new Error(reason);
    }
    function failAll(reason: string): never {
      const all: number[] = new Array<number>(tileCount);
      for (let k: number = 0; k < tileCount; ++k) all[k] = k;
      return fail(all, reason);
    }
    const packFaceNumeric: boolean = edgeStride <= 2_097_151;
    const faceStrideBig: bigint = packFaceNumeric ? 0n : BigInt(edgeStride);
    const faces: Map<number | bigint, number> = new Map();
    const edges: Map<number, IContourEdgeRowsUse> = new Map();
    const links: Map<number, Map<number, Set<number>>> = new Map();
    for (let ti: number = 0; ti < tileCount; ti++) {
      const tile: Path["tiles"][number] = tiles[ti]!;
      const id0: number = node(tile[0]);
      const id1: number = node(tile[1]);
      const id2: number = node(tile[2]);
      // Reuse precomputed step area instead of recomputing triangleArea per tile.
      const measure: number = areas[steps[ti]!]!;
      if (id0 === id1 || id1 === id2 || id0 === id2 || measure <= 0)
        fail([ti], "A contour tiling has a repeated or unresolved-area face");
      // Sort 3 distinct IDs inline without array allocation.
      let s0: number = id0,
        s1: number = id1,
        s2: number = id2;
      if (s0 > s1) {
        const tmp = s0;
        s0 = s1;
        s1 = tmp;
      }
      if (s1 > s2) {
        const tmp = s1;
        s1 = s2;
        s2 = tmp;
      }
      if (s0 > s1) {
        const tmp = s0;
        s0 = s1;
        s1 = tmp;
      }
      const face: number | bigint = packFaceNumeric
        ? (s0 * edgeStride + s1) * edgeStride + s2
        : (BigInt(s0) * faceStrideBig + BigInt(s1)) * faceStrideBig + BigInt(s2);
      const previous: number | undefined = faces.get(face);
      if (previous !== undefined)
        fail([previous, ti], "A contour tiling repeats a sheet face");
      faces.set(face, ti);
      for (let k: number = 0; k < 3; k++) {
        const p: number = k === 0 ? id0 : k === 1 ? id1 : id2;
        const q: number = k === 0 ? id1 : k === 1 ? id2 : id0;
        const r: number = k === 0 ? id2 : k === 1 ? id0 : id1;
        const key: number = edgeKey(p, q);
        let edge: IContourEdgeRowsUse | undefined = edges.get(key);
        if (edge === undefined) {
          edge = { uses: 0, orientation: 0, rows: [] };
          edges.set(key, edge);
        }
        edge.uses++;
        edge.orientation += p < q ? 1 : -1;
        edge.rows.push(ti);
        let link: Map<number, Set<number>> | undefined = links.get(p);
        if (link === undefined) {
          link = new Map();
          links.set(p, link);
        }
        let lq: Set<number> | undefined = link.get(q);
        if (lq === undefined) {
          lq = new Set();
          link.set(q, lq);
        }
        let lr: Set<number> | undefined = link.get(r);
        if (lr === undefined) {
          lr = new Set();
          link.set(r, lr);
        }
        lq.add(r);
        lr.add(q);
      }
    }
    for (const [key, edge] of edges) {
      const boundary: IContourEdgeUse | undefined = boundaries.get(key);
      const exterior: boolean = boundary?.uses === 1;
      const expected: number = exterior ? 1 : 2;
      if (edge.uses > expected)
        fail(
          edge.rows.slice(0, expected + 1),
          "A contour tiling repeats a sheet edge",
        );
      if (
        edge.uses !== expected ||
        edge.orientation !== (exterior ? boundary!.orientation : 0)
      ) {
        if (edge.uses === expected)
          fail(
            edge.rows,
            "A contour tiling leaves an unpaired oriented sheet edge",
          );
        failAll("A contour tiling leaves an unpaired oriented sheet edge");
      }
    }
    for (const key of boundaries.keys())
      if (!edges.has(key))
        failAll("A contour walk has unsupported boundary incidence");
    for (const [vertex, link] of links) {
      const first: number = link.keys().next().value!;
      const seen: Set<number> = new Set([first]),
        queue: number[] = [first];
      for (let k: number = 0; k < queue.length; k++)
        for (const next of link.get(queue[k]!)!)
          if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
      let ends: number = 0;
      let badDegree: boolean = false;
      for (const neighbors of link.values()) {
        const deg: number = neighbors.size;
        if (deg === 1) ends++;
        else if (deg !== 2) {
          badDegree = true;
          break;
        }
      }
      if (
        seen.size !== link.size ||
        badDegree ||
        ends !== (boundaryVertices.has(vertex) ? 2 : 0)
      )
        failAll("A contour tiling pinches its sheet vertex link");
    }
  }
  const open: IBinaryMinHeap<Path> = createBinaryMinHeap(
    (x: Path, y: Path): boolean =>
      x.score < y.score || (x.score === y.score && x.serial < y.serial),
  );
  function push(path: Path): void {
    open.push(path);
    const sz: number = open.size();
    if (sz > peakQueue) peakQueue = sz;
  }
  const initial: Path | undefined = solve([]);
  if (initial === undefined)
    throw new Error("No finite-area periodic contour path exists");
  function publish(path: Path, qualified: boolean): void {
    const finite: Path["tiles"] = [];
    for (let i: number = 0; i < path.tiles.length; ++i)
      if (areas[path.steps[i]!]! > 0) finite.push(path.tiles[i]!);
    if (finite.length === 0)
      throw new Error("No positive-area contour primitive exists");
    const omitted: number = path.tiles.length - finite.length;
    if (omitted)
      diagnostics.add(
        `Zero-area contour primitive count omitted: ${omitted}; retained tile count: ${finite.length}`,
      );
    for (let i: number = 0; i < finite.length; ++i) {
      const tile = finite[i]!;
      emit(tile[0], tile[1], tile[2]);
    }
    observe?.({
      n,
      m,
      dpCalls,
      expandedConflicts,
      peakQueue,
      qualified: qualified && omitted === 0,
      diagnostics: [...diagnostics],
    });
  }
  if (boundaryProblems.length) {
    for (const reason of boundaryProblems) diagnostics.add(reason);
    diagnostics.add("Candidate retained without a manifold boundary claim");
    publish(initial, false);
    return;
  }
  push(initial);
  const visited: Set<string> = new Set([""]);
  while (open.size() > 0) {
    const path: Path = open.pop();
    conflict = [];
    let failure: Error | undefined;
    try {
      admit(path);
    } catch (error: unknown) {
      failure =
        error instanceof Error
          ? error
          : new Error(String(error), { cause: error });
    }
    if (failure === undefined) {
      publish(path, true);
      return;
    }
    expandedConflicts++;
    diagnostics.add(`Rejected search candidate: ${failure.message}`);
    if (!conflict.length) throw failure;
    const baseForbidden: number[] = path.forbidden;
    for (let ci: number = 0; ci < conflict.length; ++ci) {
      const step: number = conflict[ci]!;
      // Insert `step` into the already-sorted `baseForbidden` without Set/sort overhead.
      const nextForbidden: number[] = new Array<number>(baseForbidden.length + 1);
      let insertedStep: boolean = false;
      let duplicate: boolean = false;
      let wi: number = 0;
      for (let k: number = 0; k < baseForbidden.length; ++k) {
        const v: number = baseForbidden[k]!;
        if (v === step) {
          duplicate = true;
          break;
        }
        if (!insertedStep && step < v) {
          nextForbidden[wi++] = step;
          insertedStep = true;
        }
        nextForbidden[wi++] = v;
      }
      if (duplicate) continue;
      if (!insertedStep) nextForbidden[wi] = step;
      const key: string = nextForbidden.join(",");
      if (visited.has(key)) continue;
      if (dpCalls >= limit) {
        diagnostics.add(
          `Contour solve limit ${limit} reached. The minimum-area strip remains unqualified.`,
        );
        publish(initial, false);
        return;
      }
      visited.add(key);
      const next: Path | undefined = solve(nextForbidden);
      if (next !== undefined) push(next);
    }
  }
  diagnostics.add(
    "No qualified periodic path exists; the candidate remains displayable and unqualified",
  );
  publish(initial, false);
}
