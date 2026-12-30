import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { IShortestPathEntry } from "../shortest-path/IShortestPathEntry";
import { searchShortestPaths } from "../shortest-path/searchShortestPaths";
import type { IImplicitContactRings } from "./IImplicitContactRings";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IImplicitRegionIndexInput } from "./IImplicitRegionIndexInput";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { buildImplicitContactRings } from "./buildImplicitContactRings";
import { collectImplicitMembers } from "./collectImplicitMembers";
import { prepareImplicitGrid } from "./prepareImplicitGrid";
import { prepareRegionSurface } from "./prepareRegionSurface";
import { weldImplicitRegionVertices } from "./weldImplicitRegionVertices";

/**
 * Prepare the shared pair-independent region index of one mesh.
 *
 * Member lists, region-interior triangles and the 1 µm vertex weld are pure
 * functions of the mesh's rest positions and region labels. Computing them
 * once, lazily, and sharing them across every per-joint contact preparation
 * keeps each query bit-identical to the per-instance computation it replaces:
 * the fused triangle scan appends each region's triples in triangle-buffer
 * order exactly as a dedicated scan would, and the welded-vertex numbering is
 * an opaque relabeling the Dijkstra relaxation never compares numerically.
 *
 * @reference [SciPy](https://github.com/scipy/scipy): the shortest paths over a mesh
 */
export function prepareImplicitRegionIndex(
  input: IImplicitRegionIndexInput,
  topology?: IImplicitRegionIndex,
): IImplicitRegionIndex {
  const { regions, restPositions, vertexRegions, deviation = DRAWN_DEVIATION } = input;
  if (!(deviation > 0 && deviation < Infinity))
    throw new Error("A sampled contact field needs a deviation above zero.");
  const regionCount: number = regions.length;
  const indices: ArrayLike<number> | null | undefined = input.indices;

  let memberLists: Int32Array[] | undefined;
  function membersOf(r: number): Int32Array {
    if (topology?.membersOf) return topology.membersOf(r);
    memberLists ??= collectImplicitMembers(vertexRegions, regionCount);
    return memberLists[r]!;
  }

  // Rest field samplers, lazily once per region.
  type Grid = ReturnType<typeof prepareImplicitGrid>;
  const grids: (Grid | null)[] = new Array<Grid | null>(regionCount).fill(null);
  function gridOf(r: number): Grid {
    let grid: Grid | null = grids[r]!;
    if (grid === null) {
      grid = prepareImplicitGrid(regions[r]!, deviation);
      grids[r] = grid;
    }
    return grid;
  }

  // All regions' interior triangles in one fused count-and-fill scan of the
  // triangle buffer: each region's packed triples come out in buffer order,
  // identical to a dedicated per-region scan. `null` everywhere when the mesh
  // has no indices.
  let scanned: boolean = false;
  let regionTris: (Int32Array | null)[] = [];
  let seamTris: Int32Array = new Int32Array(0);
  function scanTriangles(): void {
    if (indices === undefined || indices === null || indices.length < 3) {
      scanned = true;
      regionTris = new Array<Int32Array | null>(regionCount).fill(null);
      seamTris = new Int32Array(0);
      return;
    }
    const vr: ArrayLike<number> = vertexRegions;
    const counts: Int32Array = new Int32Array(regionCount);
    let seamTriCount: number = 0;
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (vr[a] === vr[b] && vr[b] === vr[c]) {
        if (vr[a]! >= 0) counts[vr[a]!] = counts[vr[a]!]! + 1;
      } else {
        seamTriCount += 1;
      }
    }
    const packed: Int32Array[] = Array.from(
      { length: regionCount },
      (_: unknown, r: number): Int32Array => new Int32Array(3 * counts[r]!),
    );
    const cursors: Int32Array = new Int32Array(regionCount);
    const seams: Int32Array = new Int32Array(3 * seamTriCount);
    let seamCursor: number = 0;
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (vr[a] === vr[b] && vr[b] === vr[c]) {
        if (vr[a]! >= 0) {
          const r: number = vr[a]!;
          const at: number = cursors[r]!;
          packed[r]![at] = a;
          packed[r]![at + 1] = b;
          packed[r]![at + 2] = c;
          cursors[r] = at + 3;
        }
      } else {
        seams[seamCursor] = a;
        seams[seamCursor + 1] = b;
        seams[seamCursor + 2] = c;
        seamCursor += 3;
      }
    }
    regionTris = packed;
    seamTris = seams;
    scanned = true;
  }
  function regionTrisOf(r: number): Int32Array | null {
    if (topology) return topology.regionTrisOf(r);
    if (!scanned) scanTriangles();
    return regionTris[r]!;
  }

  // Lazily prepared watertight surface factories; unused regions pay nothing.
  const surfaceBuilt: Uint8Array = new Uint8Array(regionCount);
  const surfaceFactories: ((() => IRegionSurfaceQuery) | null)[] = new Array<
    (() => IRegionSurfaceQuery) | null
  >(regionCount).fill(null);
  function surfaceFactoryOf(r: number): (() => IRegionSurfaceQuery) | null {
    if (surfaceBuilt[r]) return surfaceFactories[r]!;
    const members = membersOf(r);
    // Empty regions, point clouds and triangles with normals need no field samples.
    const factory = members.length === 0 ? null : prepareRegionSurface(
      restPositions,
      members,
      vertexRegions,
      r,
      (x, y, z, out) => gridOf(r)(x, y, z, out),
      indices,
      input.restNormals,
      regionTrisOf(r) ?? undefined,
    );
    surfaceFactories[r] = factory;
    surfaceBuilt[r] = 1;
    return factory;
  }

  // Lazily initialized rest-pose surfaces for rest-relative PBD penetration
  // depth bounds (`budget <= min(clearance, signedRest) - signedPosed`).
  const restSurfaces: (IRegionSurfaceQuery | null)[] = new Array<
    IRegionSurfaceQuery | null
  >(regionCount).fill(null);
  function restSurfaceOf(r: number): IRegionSurfaceQuery | null {
    let surface: IRegionSurfaceQuery | null = restSurfaces[r]!;
    if (surface !== null) return surface;
    const factory: (() => IRegionSurfaceQuery) | null = surfaceFactoryOf(r);
    if (factory === null) return null;
    surface = factory();
    surface.refit(restPositions);
    restSurfaces[r] = surface;
    return surface;
  }

  // The edges `[from, to]` across each ordered pair's seam, in triangle order,
  // from one pass over the triangles between regions.
  let seamEdges: Map<number, (readonly [number, number])[]> | undefined;
  function seamEdgesOf(key: number): readonly (readonly [number, number])[] {
    if (topology?.seamEdgesOf) return topology.seamEdgesOf(key);
    if (seamEdges === undefined) {
      if (!scanned) scanTriangles();
      const edges: Map<number, (readonly [number, number])[]> = new Map();
      const add = (u: number, w: number): void => {
        const from: number = vertexRegions[u]!;
        const to: number = vertexRegions[w]!;
        if (from === to || from < 0 || to < 0) return;
        const pair: number = from * regionCount + to;
        const list: (readonly [number, number])[] | undefined = edges.get(pair);
        if (list === undefined) edges.set(pair, [[u, w]]);
        else list.push([u, w]);
      };
      for (let t: number = 0; t < seamTris.length; t += 3) {
        const a: number = seamTris[t]!;
        const b: number = seamTris[t + 1]!;
        const c: number = seamTris[t + 2]!;
        add(a, b);
        add(b, a);
        add(b, c);
        add(c, b);
        add(c, a);
        add(a, c);
      }
      seamEdges = edges;
    }
    return seamEdges.get(key) ?? [];
  }

  // The 1 μm vertex weld over the whole mesh, built on first geodesic demand.
  // A vertex's physical identity is its quantized rest position; the numbering
  // is opaque to every consumer.
  let vToPhys: Int32Array | undefined;
  /** A welded vertex's node in the region's network, the same for its seam copies. */
  let place: Int32Array | undefined;
  const networks: (IRegionNetwork | undefined)[] = [];
  /** The welded edges inside one region, which every partner's search walks. */
  function networkOf(r: number): IRegionNetwork {
    const known: IRegionNetwork | undefined = networks[r];
    if (known !== undefined) return known;
    vToPhys ??=
      weldImplicitRegionVertices(restPositions, vertexRegions.length);
    const weld: Int32Array = vToPhys;
    const nodeOf = place ??= new Int32Array(vertexRegions.length);
    const nodes: Map<number, number> = new Map();
    for (const v of membersOf(r)) {
      let node: number | undefined = nodes.get(weld[v]!);
      if (node === undefined) nodes.set(weld[v]!, (node = nodes.size));
      nodeOf[v] = node;
    }
    const tris: Int32Array = regionTrisOf(r)!;
    const head: Int32Array = new Int32Array(nodes.size).fill(-1);
    const to: Int32Array = new Int32Array(2 * tris.length);
    const length: Float64Array = new Float64Array(2 * tris.length);
    const next: Int32Array = new Int32Array(2 * tris.length);
    let edges: number = 0;
    const join = (a: number, b: number): void => {
      const from: number = nodeOf[a]!;
      const end: number = nodeOf[b]!;
      if (from === end) return;
      const long: number = hypotBinary64(
        restPositions[3 * b]! - restPositions[3 * a]!,
        restPositions[3 * b + 1]! - restPositions[3 * a + 1]!,
        restPositions[3 * b + 2]! - restPositions[3 * a + 2]!,
      );
      for (const [u, w] of [
        [from, end],
        [end, from],
      ] as const) {
        to[edges] = w;
        length[edges] = long;
        next[edges] = head[u]!;
        head[u] = edges++;
      }
    };
    for (let t: number = 0; t < tris.length; t += 3) {
      join(tris[t]!, tris[t + 1]!);
      join(tris[t + 1]!, tris[t + 2]!);
      join(tris[t + 2]!, tris[t]!);
    }
    return (networks[r] = { count: nodes.size, head, to, length, next });
  }

  // Region-scoped welded-vertex bounded multi-source Dijkstra geodesic
  // distance from shared region seams (SciPy csgraph._shortest_path, BSD
  // 3-Clause; Du et al. SCA 2024 eq. 7; Müller et al. CVPR 2021). Returns
  // `null` for disconnected region pairs (no shared mesh edges -> geodesic =
  // +Infinity).
  const geodesicCache: Map<number, Map<number, number> | null> = new Map();
  function geodesicToPartner(
    selfR: number,
    partnerR: number,
  ): Map<number, number> | null {
    const key: number = selfR * regionCount + partnerR;
    if (geodesicCache.has(key)) return geodesicCache.get(key)!;
    if (indices === undefined || indices === null || indices.length < 3) {
      geodesicCache.set(key, null);
      return null;
    }
    const pos: ArrayLike<number> = restPositions;
    // Past both fields' supports the seam bounds nothing.
    const maxDist: number =
      2 * Math.max(regions[selfR]!.radius, regions[partnerR]!.radius);
    const sources: IShortestPathEntry[] = [];
    // Keep source vertex ordinals until a reachable seam actually needs the network.
    for (const [u, w] of seamEdgesOf(key)) {
      const d: number = hypotBinary64(
        pos[3 * u]! - pos[3 * w]!,
        pos[3 * u + 1]! - pos[3 * w + 1]!,
        pos[3 * u + 2]! - pos[3 * w + 2]!,
      );
      if (d < maxDist) sources.push({ node: u, distance: d });
    }
    if (sources.length === 0) {
      geodesicCache.set(key, null);
      return null;
    }
    const { count, head, to, length, next } = networkOf(selfR);
    const nodeOf = place!;
    for (const source of sources) source.node = nodeOf[source.node]!;
    const physDist: Float64Array = searchShortestPaths({
      count,
      sources,
      edges: (
        node: number,
        offer: (other: number, length: number) => void,
      ): void => {
        for (let e: number = head[node]!; e !== -1; e = next[e]!)
          offer(to[e]!, length[e]!);
      },
      limit: maxDist,
    });
    const selfMembers: Int32Array = membersOf(selfR);
    // Map only vertices within `maxDist` of the seam back to original indices.
    const distByVert: Map<number, number> = new Map();
    for (let i: number = 0; i < selfMembers.length; ++i) {
      const v: number = selfMembers[i]!;
      const d: number = physDist[nodeOf[v]!]!;
      if (d < maxDist) distByVert.set(v, d);
    }
    geodesicCache.set(key, distByVert);
    return distByVert;
  }

  const ringsCache: (IImplicitContactRings | null | undefined)[] = new Array<
    IImplicitContactRings | null | undefined
  >(regionCount).fill(undefined);
  function regionRingsOf(r: number): IImplicitContactRings | null {
    const cached: IImplicitContactRings | null | undefined = ringsCache[r];
    if (cached !== undefined) return cached;
    const triangles: Int32Array | null = regionTrisOf(r);
    if (triangles === null || triangles.length === 0) {
      ringsCache[r] = null;
      return null;
    }
    const vertices = membersOf(r);
    vToPhys ??= weldImplicitRegionVertices(restPositions, vertexRegions.length);
    const built: IImplicitContactRings = buildImplicitContactRings(
      restPositions,
      vertices,
      triangles,
      vToPhys,
    );
    ringsCache[r] = built;
    return built;
  }

  return {
    membersOf,
    seamEdgesOf,
    gridOf,
    surfaceFactoryOf,
    restSurfaceOf,
    regionTrisOf,
    geodesicToPartner,
    regionRingsOf,
  };
}

/** The welded edges of one region as lists of directed edges by their first node. */
interface IRegionNetwork {
  /** How many welded vertices the region has. */
  readonly count: number;

  /** The first edge of each node, or -1. */
  readonly head: Int32Array;

  /** The node that each edge leads to. */
  readonly to: Int32Array;

  /** The length of each edge, metres. */
  readonly length: Float64Array;

  /** The next edge of the same node, or -1. */
  readonly next: Int32Array;
}
