import type {
  IAutoMovieRefineSubdivisionCage,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import type { ISubdivisionStencilRows } from "../subdivision-fitting/ISubdivisionStencilRows";
import { refineSubdivisionStencilsCsr } from "../subdivision-fitting/refineSubdivisionStencilsCsr";
import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { limitSubdivisionTopologyRowsCsr } from "./limitSubdivisionTopologyRowsCsr";
import { refineSubdivisionTopologyStep } from "./refineSubdivisionTopologyStep";

/**
 * Compile a fixed-topology multi-level Catmull-Clark stencil table once.
 *
 * Refinement and semi-sharp crease propagation follow Catmull and Clark (1978),
 * DeRose, Kass and Truong (1998), and Pixar OpenSubdiv `Sdc::Crease` and
 * `Far::StencilTableFactory::Create`. Each level's sparse rows are composed
 * directly in CSR form over the cage via `refineSubdivisionStencilsCsr`. With
 * `projectToLimit`, the final quad level's Catmull-Clark limit masks of
 * `limitSubdivisionTopologyRowsCsr` are applied through the same CSR rows;
 * crease-adjacent vertices use `prepareSubdivisionRingPositionWeights`, whose
 * smooth, crease and corner masks are the existing subdivision-ring masks.
 * Semantic named loops gain one edge midpoint per loop edge at each level,
 * matching the topology's vertex-before-edge-before-face numbering.
 */
export function refineSubdivisionCage(
  props: IAutoMovieRefineSubdivisionCage.IProps,
): IAutoMovieRefineSubdivisionCage.IResult {
  const { cage } = props;
  if (props.levels !== 1 && props.levels !== 2)
    throw new Error("subdivision refinement levels must be 1 or 2");
  const projectToLimit: boolean = props.projectToLimit ?? true;
  const initial = admitSubdivisionCage(cage);
  let topology: IAutoMovieSubdivisionTopology = initial.topology;
  let uvs: number[] | null = initial.uvs;
  let cornerUvs: number[] | null = initial.cornerUvs;
  let parameterFaces: number[] | null =
    props.semanticCageFaces === undefined ? null : initial.parameterFaces;

  const cageVertexCount: number = topology.vertexCount;
  const identityOffsets: Int32Array = new Int32Array(cageVertexCount + 1);
  const identityIndices: Int32Array = new Int32Array(cageVertexCount);
  const identityWeights: Float64Array = new Float64Array(cageVertexCount);
  for (let i: number = 0; i < cageVertexCount; ++i) {
    identityOffsets[i] = i;
    identityIndices[i] = i;
    identityWeights[i] = 1;
  }
  identityOffsets[cageVertexCount] = cageVertexCount;
  let rows: ISubdivisionStencilRows = {
    rowCount: cageVertexCount,
    columnCount: cageVertexCount,
    offsets: identityOffsets,
    indices: identityIndices,
    weights: identityWeights,
  };

  const topologies: IAutoMovieSubdivisionTopology[] = [topology];
  for (let step: number = 0; step < props.levels; ++step) {
    rows = refineSubdivisionStencilsCsr(topology, rows);
    const next = refineSubdivisionTopologyStep(
      topology,
      uvs,
      cornerUvs,
      parameterFaces,
    );
    topology = next.topology;
    uvs = next.uvs;
    cornerUvs = next.cornerUvs;
    parameterFaces = next.parameterFaces;
    topologies.push(topology);
  }
  const finalTopology: IAutoMovieSubdivisionTopology = topology;
  const refinedVertexCount: number = finalTopology.vertexCount;
  const stencil: ISubdivisionStencilRows = projectToLimit
    ? limitSubdivisionTopologyRowsCsr(finalTopology, rows)
    : rows;
  const quadCount: number = finalTopology.faceOffsets.length - 1;
  const finalFaceVertices: number[] = finalTopology.faceVertices;
  const finalFaceOffsets: number[] = finalTopology.faceOffsets;
  const quads: Int32Array = Int32Array.from(finalFaceVertices);
  const triangles: Int32Array = new Int32Array(quadCount * 6);
  for (let f: number = 0; f < quadCount; ++f) {
    const start: number = finalFaceOffsets[f]!;
    const a: number = finalFaceVertices[start]!;
    const b: number = finalFaceVertices[start + 1]!;
    const c: number = finalFaceVertices[start + 2]!;
    const d: number = finalFaceVertices[start + 3]!;
    const t: number = 6 * f;
    triangles[t] = a;
    triangles[t + 1] = b;
    triangles[t + 2] = c;
    triangles[t + 3] = a;
    triangles[t + 4] = c;
    triangles[t + 5] = d;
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
    ...(props.semanticCageFaces === undefined || parameterFaces === null
      ? {}
      : {
          semanticFaces: propagateFaces(
            quadCount,
            parameterFaces,
            cage.faces.length,
            props.semanticCageFaces,
          ),
        }),
    uvs: uvs === null ? null : Float64Array.from(uvs),
    uvFaces: cornerUvs === null ? null : Int32Array.from(cornerUvs),
  };
}

function findEdgeInFan(
  topology: IAutoMovieSubdivisionTopology,
  a: number,
  b: number,
): number {
  const start: number = topology.fanEdgeOffsets[a]!;
  const end: number = topology.fanEdgeOffsets[a + 1]!;
  const fanEdges: number[] = topology.fanEdges;
  const edgeVertices: number[] = topology.edgeVertices;
  for (let at: number = start; at < end; ++at) {
    const e: number = fanEdges[at]!;
    if (edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - a === b) return e;
  }
  return -1;
}

function propagateLoops(
  topologies: readonly IAutoMovieSubdivisionTopology[],
  loops: Readonly<Record<string, readonly number[]>>,
): Record<string, Int32Array> {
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
      const next: number[] = new Array<number>(current.length * 2);
      for (let k: number = 0; k < current.length; ++k) {
        const a: number = current[k]!;
        const b: number = current[(k + 1) % current.length]!;
        const edge: number = findEdgeInFan(topology, a, b);
        if (edge === -1)
          throw new Error(
            `semantic loop ${name} names vertices ${a} and ${b} that are not joined by a cage edge`,
          );
        next[2 * k] = a;
        next[2 * k + 1] = topology.vertexCount + edge;
      }
      current = next;
    }
    result[name] = Int32Array.from(current);
  }
  return result;
}

function propagateFaces(
  quadCount: number,
  parameterFaces: readonly number[],
  cageFaceCount: number,
  groups: Readonly<Record<string, readonly number[]>>,
): Record<string, Int32Array> {
  const result: Record<string, Int32Array> = {};
  for (const [name, listed] of Object.entries(groups)) {
    const faces: Set<number> = new Set();
    for (const face of listed) {
      if (!Number.isInteger(face) || face < 0 || face >= cageFaceCount)
        throw new Error(
          `semantic face group ${name} names unknown cage face ${face}`,
        );
      faces.add(face);
    }
    const quads: number[] = [];
    for (let q: number = 0; q < quadCount; ++q) {
      if (faces.has(parameterFaces[4 * q]!)) quads.push(q);
    }
    result[name] = Int32Array.from(quads);
  }
  return result;
}
