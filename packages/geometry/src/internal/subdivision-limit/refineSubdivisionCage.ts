import type {
  IAutoMovieRefineSubdivisionCage,
  IAutoMovieSubdivisionLevel,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import { refineSubdivisionStencils } from "../subdivision-fitting/refineSubdivisionStencils";
import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { refineSubdivisionLevel } from "../subdivision-refinement/refineSubdivisionLevel";
import { limitSubdivisionTopologyRows } from "./limitSubdivisionTopologyRows";

/**
 * Compile a fixed-topology multi-level Catmull-Clark stencil table once.
 *
 * Refinement and semi-sharp crease propagation reuse `refineSubdivisionLevel`
 * and `refineSubdivisionStencils` (Catmull and Clark 1978; DeRose, Kass and
 * Truong 1998; Pixar OpenSubdiv `Sdc::Crease` and
 * `Far::StencilTableFactory::Create`). Each level's sparse rows are composed
 * into one CSR matrix over the cage. With `projectToLimit`, the final quad
 * level's Catmull-Clark limit masks of `limitSubdivisionTopologyRows` are
 * applied through the same rows; crease-adjacent vertices use
 * `prepareSubdivisionRingPositionWeights`, whose smooth, crease and corner
 * masks are the existing subdivision-ring masks. Semantic named loops gain
 * one edge midpoint per loop edge at each level, matching the topology's
 * vertex-before-edge-before-face numbering.
 */
export function refineSubdivisionCage(
  props: IAutoMovieRefineSubdivisionCage.IProps,
): IAutoMovieRefineSubdivisionCage.IResult {
  const { cage } = props;
  if (props.levels !== 1 && props.levels !== 2)
    throw new Error("subdivision refinement levels must be 1 or 2");
  const projectToLimit: boolean = props.projectToLimit ?? true;
  let level = admitSubdivisionCage(cage);
  if (level.positions.some((value: number): boolean => !Number.isFinite(value)))
    throw new Error("subdivision cage positions must be finite");
  const cageVertexCount: number = level.topology.vertexCount;
  let rows: Array<Map<number, number>> = Array.from(
    { length: cageVertexCount },
    (_: unknown, i: number): Map<number, number> => new Map([[i, 1]]),
  );
  const topologies: IAutoMovieSubdivisionTopology[] = [level.topology];
  for (let step: number = 0; step < props.levels; ++step) {
    rows = refineSubdivisionStencils(level.topology, rows);
    level = refineSubdivisionLevel(level);
    topologies.push(level.topology);
  }
  const finalTopology: IAutoMovieSubdivisionTopology = level.topology;
  const refinedVertexCount: number = finalTopology.vertexCount;
  const finalRows: Array<Map<number, number>> = projectToLimit
    ? limitSubdivisionTopologyRows(finalTopology, rows)
    : rows;
  const stencil = packRows(finalRows);
  const quads: Int32Array = Int32Array.from(finalTopology.faceVertices);
  const triangles: Int32Array = new Int32Array((finalTopology.faceOffsets.length - 1) * 6);
  for (
    let f: number = 0;
    f + 1 < finalTopology.faceOffsets.length;
    ++f
  ) {
    const start: number = finalTopology.faceOffsets[f]!;
    const a: number = finalTopology.faceVertices[start]!;
    const b: number = finalTopology.faceVertices[start + 1]!;
    const c: number = finalTopology.faceVertices[start + 2]!;
    const d: number = finalTopology.faceVertices[start + 3]!;
    triangles.set([a, b, c, a, c, d], 6 * f);
  }
  return {
    cageVertexCount,
    refinedVertexCount,
    levels: props.levels,
    projectToLimit,
    quads,
    triangles,
    offsets: stencil.offsets,
    indices: stencil.indices,
    weights: stencil.weights,
    semanticLoops: propagateLoops(topologies, props.semanticCageLoops ?? {}),
    ...(props.semanticCageFaces === undefined
      ? {}
      : {
          semanticFaces: propagateFaces(
            level,
            cage.faces.length,
            props.semanticCageFaces,
          ),
        }),
    uvs: level.uvs === null ? null : Float64Array.from(level.uvs),
    uvFaces:
      level.cornerUvs === null ? null : Int32Array.from(level.cornerUvs),
  };
}

function packRows(rows: ReadonlyArray<ReadonlyMap<number, number>>): {
  offsets: Int32Array;
  indices: Int32Array;
  weights: Float64Array;
} {
  const offsets: Int32Array = new Int32Array(rows.length + 1);
  const indices: number[] = [];
  const weights: number[] = [];
  rows.forEach(
    (row: ReadonlyMap<number, number>, i: number): void => {
      for (const [index, weight] of row)
        if (weight !== 0) {
          indices.push(index);
          weights.push(weight);
        }
      offsets[i + 1] = indices.length;
    },
  );
  return {
    offsets,
    indices: Int32Array.from(indices),
    weights: Float64Array.from(weights),
  };
}

function propagateLoops(
  topologies: readonly IAutoMovieSubdivisionTopology[],
  loops: Readonly<Record<string, readonly number[]>>,
): Record<string, Int32Array> {
  const edgeMaps: Array<Map<number, number>> = [];
  function edgeMap(topology: IAutoMovieSubdivisionTopology): Map<number, number> {
    const slot: number = topologies.indexOf(topology);
    let map: Map<number, number> | undefined = edgeMaps[slot];
    if (map !== undefined) return map;
    map = new Map();
    for (let e: number = 0; e < topology.edgeSharpness.length; ++e) {
      const a: number = topology.edgeVertices[2 * e]!;
      const b: number = topology.edgeVertices[2 * e + 1]!;
      map.set(
        Math.min(a, b) * topology.vertexCount + Math.max(a, b),
        e,
      );
    }
    edgeMaps[slot] = map;
    return map;
  }
  const result: Record<string, Int32Array> = {};
  for (const [name, listed] of Object.entries(loops)) {
    if (listed.length === 0) throw new Error(`semantic loop ${name} is empty`);
    const initial: number[] = [...listed];
    if (initial.length > 1 && initial[0] === initial.at(-1)) initial.pop();
    if (initial.length < 2)
      throw new Error(`semantic loop ${name} needs at least two vertices`);
    for (const vertex of initial)
      if (
        !Number.isInteger(vertex) ||
        vertex < 0 ||
        vertex >= topologies[0]!.vertexCount
      )
        throw new Error(
          `semantic loop ${name} names unknown cage vertex ${vertex}`,
        );
    if (new Set(initial).size !== initial.length)
      throw new Error(`semantic loop ${name} repeats a cage vertex`);
    let current: number[] = initial;
    for (let step: number = 0; step + 1 < topologies.length; ++step) {
      const topology: IAutoMovieSubdivisionTopology = topologies[step]!;
      const map: Map<number, number> = edgeMap(topology);
      const next: number[] = [];
      for (let k: number = 0; k < current.length; ++k) {
        const a: number = current[k]!;
        const b: number = current[(k + 1) % current.length]!;
        const edge: number | undefined = map.get(
          Math.min(a, b) * topology.vertexCount + Math.max(a, b),
        );
        if (edge === undefined)
          throw new Error(
            `semantic loop ${name} names vertices ${a} and ${b} that are not joined by a cage edge`,
          );
        next.push(a, topology.vertexCount + edge);
      }
      current = next;
    }
    result[name] = Int32Array.from(current);
  }
  return result;
}

function propagateFaces(
  level: IAutoMovieSubdivisionLevel,
  cageFaceCount: number,
  groups: Readonly<Record<string, readonly number[]>>,
): Record<string, Int32Array> {
  const quadCount: number = level.topology.faceOffsets.length - 1;
  const result: Record<string, Int32Array> = {};
  for (const [name, listed] of Object.entries(groups)) {
    const faces: Set<number> = new Set();
    for (const face of listed) {
      if (
        !Number.isInteger(face) ||
        face < 0 ||
        face >= cageFaceCount
      )
        throw new Error(
          `semantic face group ${name} names unknown cage face ${face}`,
        );
      faces.add(face);
    }
    const quads: number[] = [];
    for (let q: number = 0; q < quadCount; ++q) {
      if (faces.has(level.parameterFaces[4 * q]!)) quads.push(q);
    }
    result[name] = Int32Array.from(quads);
  }
  return result;
}
