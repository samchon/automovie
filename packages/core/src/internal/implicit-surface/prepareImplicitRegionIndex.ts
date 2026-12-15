import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IImplicitRegionIndexInput } from "./IImplicitRegionIndexInput";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { prepareImplicitGrid } from "./prepareImplicitGrid";
import { prepareRegionSurface } from "./prepareRegionSurface";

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
 */
export function prepareImplicitRegionIndex(
  input: IImplicitRegionIndexInput,
): IImplicitRegionIndex {
  const { regions, restPositions, vertexRegions } = input;
  const regionCount: number = regions.length;
  const indices: ArrayLike<number> | null | undefined = input.indices;

  // Every vertex's region bucket in ascending vertex order, built in one
  // count-and-fill pass on first demand.
  let memberLists: Int32Array[] | undefined;
  function membersOf(r: number): Int32Array {
    if (memberLists === undefined) {
      const counts: Int32Array = new Int32Array(regionCount);
      for (let v: number = 0; v < vertexRegions.length; ++v) {
        const region: number = vertexRegions[v]!;
        if (region >= 0) counts[region] = counts[region]! + 1;
      }
      const lists: Int32Array[] = Array.from(
        { length: regionCount },
        (_: unknown, r: number): Int32Array => new Int32Array(counts[r]!),
      );
      const cursors: Int32Array = new Int32Array(regionCount);
      for (let v: number = 0; v < vertexRegions.length; ++v) {
        const region: number = vertexRegions[v]!;
        if (region >= 0) lists[region]![cursors[region]!++] = v;
      }
      memberLists = lists;
    }
    return memberLists[r]!;
  }

  // Rest field samplers, lazily once per region.
  type Grid = ReturnType<typeof prepareImplicitGrid>;
  const grids: (Grid | null)[] = new Array<Grid | null>(regionCount).fill(
    null,
  );
  function gridOf(r: number): Grid {
    let grid: Grid | null = grids[r]!;
    if (grid === null) {
      grid = prepareImplicitGrid(regions[r]!);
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
    scanned = true;
    if (indices === undefined || indices === null || indices.length < 3) {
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
  }
  function regionTrisOf(r: number): Int32Array | null {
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
    surfaceBuilt[r] = 1;
    const factory: (() => IRegionSurfaceQuery) | null = prepareRegionSurface(
      restPositions,
      membersOf(r),
      vertexRegions,
      r,
      gridOf(r),
      indices,
      input.restNormals,
      regionTrisOf(r) ?? undefined,
    );
    surfaceFactories[r] = factory;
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

  // The 1 µm vertex weld over the whole mesh, built on first geodesic demand.
  // A vertex's physical identity is its quantized rest position; the numbering
  // is opaque to every consumer.
  let vToPhys: Int32Array | undefined;
  let physCount: number = 0;
  function weldAll(): void {
    const count: number = vertexRegions.length;
    const pos: ArrayLike<number> = restPositions;
    let pCap: number = 16;
    while (pCap < count * 2) pCap <<= 1;
    const pMask: number = pCap - 1;
    const pSlots: Int32Array = new Int32Array(pCap).fill(-1);
    const physQX: Int32Array = new Int32Array(count);
    const physQY: Int32Array = new Int32Array(count);
    const physQZ: Int32Array = new Int32Array(count);
    const table: Int32Array = new Int32Array(count);
    let next: number = 0;
    for (let v: number = 0; v < count; ++v) {
      const qx: number = Math.round(pos[3 * v]! * 1e6);
      const qy: number = Math.round(pos[3 * v + 1]! * 1e6);
      const qz: number = Math.round(pos[3 * v + 2]! * 1e6);
      let slot: number =
        (Math.imul(qx, 73856093) ^
          Math.imul(qy, 19349663) ^
          Math.imul(qz, 83492791)) &
        pMask;
      for (;;) {
        const cur: number = pSlots[slot]!;
        if (cur === -1) {
          physQX[next] = qx;
          physQY[next] = qy;
          physQZ[next] = qz;
          pSlots[slot] = next;
          table[v] = next++;
          break;
        }
        if (physQX[cur] === qx && physQY[cur] === qy && physQZ[cur] === qz) {
          table[v] = cur;
          break;
        }
        slot = (slot + 1) & pMask;
      }
    }
    vToPhys = table;
    physCount = next;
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
    const vr: ArrayLike<number> = vertexRegions;
    const pos: ArrayLike<number> = restPositions;
    const maxDist: number = Math.max(
      0.04,
      2 * Math.max(regions[selfR]!.radius, regions[partnerR]!.radius),
    );
    // Collect seam-crossing edges between `selfR` and `partnerR` first,
    // unrolled so the scan allocates nothing per triangle.
    const seamU: number[] = [];
    const seamD: number[] = [];
    const seamEdge = (u: number, w: number): void => {
      if (vr[u] === selfR && vr[w] === partnerR) {
        const d: number = Math.hypot(
          pos[3 * u]! - pos[3 * w]!,
          pos[3 * u + 1]! - pos[3 * w + 1]!,
          pos[3 * u + 2]! - pos[3 * w + 2]!,
        );
        if (d < maxDist) {
          seamU.push(u);
          seamD.push(d);
        }
      }
    };
    if (!scanned) scanTriangles();
    for (let t: number = 0; t < seamTris.length; t += 3) {
      const a: number = seamTris[t]!;
      const b: number = seamTris[t + 1]!;
      const c: number = seamTris[t + 2]!;
      seamEdge(a, b);
      seamEdge(b, a);
      seamEdge(b, c);
      seamEdge(c, b);
      seamEdge(c, a);
      seamEdge(a, c);
    }
    if (seamU.length === 0) {
      geodesicCache.set(key, null);
      return null;
    }

    // Weld through the shared whole-mesh table; phys ids are opaque labels
    // the relaxation order never compares.
    if (vToPhys === undefined) weldAll();
    const weld: Int32Array = vToPhys!;

    // Build adjacency only over triangles inside `selfR`.
    const selfMembers: Int32Array = membersOf(selfR);
    const selfTris: Int32Array = regionTrisOf(selfR)!;
    const adjHead: Int32Array = new Int32Array(physCount).fill(-1);
    const edgeCap: number = Math.max(1, selfTris.length * 2);
    const adjTo: Int32Array = new Int32Array(edgeCap);
    const adjLen: Float64Array = new Float64Array(edgeCap);
    const adjNext: Int32Array = new Int32Array(edgeCap);
    let ptr: number = 0;
    const pushDir = (u: number, w: number, len: number): void => {
      adjTo[ptr] = w;
      adjLen[ptr] = len;
      adjNext[ptr] = adjHead[u]!;
      adjHead[u] = ptr++;
    };
    for (let t: number = 0; t < selfTris.length; t += 3) {
      const a: number = selfTris[t]!;
      const b: number = selfTris[t + 1]!;
      const c: number = selfTris[t + 2]!;
      const pa: number = weld[a]!;
      const pb: number = weld[b]!;
      const pc: number = weld[c]!;
      if (pa !== pb) {
        const lab: number = Math.hypot(
          pos[3 * b]! - pos[3 * a]!,
          pos[3 * b + 1]! - pos[3 * a + 1]!,
          pos[3 * b + 2]! - pos[3 * a + 2]!,
        );
        pushDir(pa, pb, lab);
        pushDir(pb, pa, lab);
      }
      if (pb !== pc) {
        const lbc: number = Math.hypot(
          pos[3 * c]! - pos[3 * b]!,
          pos[3 * c + 1]! - pos[3 * b + 1]!,
          pos[3 * c + 2]! - pos[3 * b + 2]!,
        );
        pushDir(pb, pc, lbc);
        pushDir(pc, pb, lbc);
      }
      if (pc !== pa) {
        const lca: number = Math.hypot(
          pos[3 * a]! - pos[3 * c]!,
          pos[3 * a + 1]! - pos[3 * c + 1]!,
          pos[3 * a + 2]! - pos[3 * c + 2]!,
        );
        pushDir(pc, pa, lca);
        pushDir(pa, pc, lca);
      }
    }

    const physDist: Float64Array = new Float64Array(physCount).fill(Infinity);
    const heapP: number[] = [];
    const heapD: number[] = [];
    const push = (p: number, d: number): void => {
      let i: number = heapP.length;
      heapP.push(p);
      heapD.push(d);
      while (i > 0) {
        const parent: number = (i - 1) >> 1;
        if (heapD[parent]! <= d) break;
        heapP[i] = heapP[parent]!;
        heapD[i] = heapD[parent]!;
        i = parent;
      }
      heapP[i] = p;
      heapD[i] = d;
    };
    // The pop writes its pair into `popP`/`popD` instead of allocating a
    // tuple per extraction.
    let popP: number = 0;
    let popD: number = 0;
    const pop = (): void => {
      popP = heapP[0]!;
      popD = heapD[0]!;
      const lp: number = heapP.pop()!;
      const ld: number = heapD.pop()!;
      if (heapP.length > 0) {
        let i: number = 0;
        const n: number = heapP.length;
        for (;;) {
          const l: number = 2 * i + 1;
          const r: number = l + 1;
          let sm: number = i;
          let bestD: number = ld;
          if (l < n && heapD[l]! < bestD) {
            bestD = heapD[l]!;
            sm = l;
          }
          if (r < n && heapD[r]! < bestD) {
            sm = r;
          }
          if (sm === i) break;
          heapP[i] = heapP[sm]!;
          heapD[i] = heapD[sm]!;
          i = sm;
        }
        heapP[i] = lp;
        heapD[i] = ld;
      }
    };
    for (let i: number = 0; i < seamU.length; ++i) {
      const pu: number = weld[seamU[i]!]!;
      const d: number = seamD[i]!;
      if (d < physDist[pu]!) {
        physDist[pu] = d;
        push(pu, d);
      }
    }
    while (heapP.length > 0) {
      pop();
      const pu: number = popP;
      const du: number = popD;
      if (du > physDist[pu]!) continue;
      for (let e: number = adjHead[pu]!; e !== -1; e = adjNext[e]!) {
        const pw: number = adjTo[e]!;
        const nd: number = du + adjLen[e]!;
        if (nd < maxDist && nd < physDist[pw]!) {
          physDist[pw] = nd;
          push(pw, nd);
        }
      }
    }
    // Map only vertices within `maxDist` of the seam back to original indices.
    const distByVert: Map<number, number> = new Map();
    for (let i: number = 0; i < selfMembers.length; ++i) {
      const v: number = selfMembers[i]!;
      const d: number = physDist[weld[v]!]!;
      if (d < maxDist) distByVert.set(v, d);
    }
    geodesicCache.set(key, distByVert);
    return distByVert;
  }

  return {
    gridOf,
    surfaceFactoryOf,
    restSurfaceOf,
    regionTrisOf,
    geodesicToPartner,
  };
}
