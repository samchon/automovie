import type {
  IAutoMovieImplicitRegion,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { AutoMovieEngineImplicitSkinning } from "../../skinning/AutoMovieEngineImplicitSkinning";
import type { IImplicitProjector } from "./IImplicitProjector";
import type { IPreparedImplicitContact } from "./IPreparedImplicitContact";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { prepareImplicitGrid } from "./prepareImplicitGrid";
import { prepareRegionSurface } from "./prepareRegionSurface";

/**
 * Prepare the contact projection of implicit skinning: posed vertices of one
 * region that another region's field invades move out onto the two fields'
 * crease. This constrains vertices, not the chords of a coarse triangulation.
 *
 * Derived: Vaillant et al. 2013, sections 3 to 5. Each region's field rides
 * the bone that carries it rigidly. A vertex the union of the fields invades
 * marches out of the invading field and stops where the union's gradient
 * turns sharply, which is the crease `f_A = F`, `F` being the largest of the
 * other regions' fields: both regions' invaded vertices reach it from either
 * side.
 *
 * Own: a vertex of region A moves by Newton steps on
 * `d(x) = F(x) - f_A(x)` down to `max(d_rest, -c |grad d|)`, `d_rest` being
 * its value at rest and `c` the clearance. Stopping `c` short of the shared
 * crease, to first order, leaves room for both tessellations' chords. A
 * vertex already past the crease at rest, as near a joint the two fields
 * share, holds its rest value instead, so the rest pose moves nothing and the
 * move grows continuously from zero. The result depends on the pose alone.
 *
 * @param input.clearance Each side's gap to the crease, metres.
 * @returns The member lists and an independent projector per instance.
 */
export function prepareImplicitRegions(
  input: AutoMovieEngineImplicitSkinning.IContactInput,
): IPreparedImplicitContact {
  /** Newton's cap bounds a stall. A sub-micrometre step ends the march. */
  const ITERATIONS: number = 24;
  const CONVERGED: number = 1e-6;
  const { regions, carriers, restBones, pairs, clearance } = input;
  if (!(clearance >= 0))
    throw new Error("Implicit contact needs a nonnegative clearance.");
  const regionCount: number = regions.length;
  const members: number[][] = Array.from(
    { length: regionCount },
    (): number[] => [],
  );
  const partners: number[][] = Array.from(
    { length: regionCount },
    (): number[] => [],
  );
  for (const [a, b] of pairs) {
    if (a === b || a < 0 || b < 0 || a >= regionCount || b >= regionCount)
      throw new Error("Implicit contact pairs need two distinct regions.");
    partners[a]!.push(b);
    partners[b]!.push(a);
  }
  for (let v: number = 0; v < input.vertexRegions.length; ++v) {
    const region: number = input.vertexRegions[v]!;
    if (region >= 0 && partners[region]!.length > 0) members[region]!.push(v);
  }
  const lists: Int32Array[] = members.map(
    (list: number[]): Int32Array => Int32Array.from(list),
  );

  const restExcess: Float64Array = new Float64Array(input.vertexRegions.length);
  type Grid = ReturnType<typeof prepareImplicitGrid>;
  const grids: (Grid | null)[] = regions.map(
    (field: IAutoMovieImplicitRegion, r: number): Grid | null =>
      partners[r]!.length === 0 ? null : prepareImplicitGrid(field),
  );
  // Lazily prepare per-region watertight surface factories so unused regions
  // (e.g. face/mouth regions never touching a partner) pay zero build cost.
  const surfaceBuilt: Uint8Array = new Uint8Array(regionCount);
  const surfaceFactories: ((() => IRegionSurfaceQuery) | null)[] = new Array<
    (() => IRegionSurfaceQuery) | null
  >(regionCount).fill(null);
  function surfaceFactoryOf(r: number): (() => IRegionSurfaceQuery) | null {
    if (surfaceBuilt[r]) return surfaceFactories[r]!;
    surfaceBuilt[r] = 1;
    const factory: (() => IRegionSurfaceQuery) | null =
      partners[r]!.length === 0
        ? null
        : prepareRegionSurface(
            input.restPositions,
            lists[r]!,
            input.vertexRegions,
            r,
            grids[r]!,
            input.indices,
            input.restNormals,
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
    surface.refit(input.restPositions);
    restSurfaces[r] = surface;
    return surface;
  }

  // Lazily cached triangles belonging entirely to one region (used for both
  // region-scoped geodesic Dijkstra and C0 1-ring edge-chord penetration).
  const regionTrisCache: (Int32Array | null | undefined)[] = new Array<
    Int32Array | null | undefined
  >(regionCount).fill(undefined);
  function regionTrisOf(r: number): Int32Array | null {
    const cached: Int32Array | null | undefined = regionTrisCache[r];
    if (cached !== undefined) return cached;
    const indices: ArrayLike<number> | null | undefined = input.indices;
    if (indices === undefined || indices === null || indices.length < 3) {
      regionTrisCache[r] = null;
      return null;
    }
    const vr: ArrayLike<number> = input.vertexRegions;
    const tris: number[] = [];
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (vr[a] === r && vr[b] === r && vr[c] === r) tris.push(a, b, c);
    }
    const packed: Int32Array = Int32Array.from(tris);
    regionTrisCache[r] = packed;
    return packed;
  }

  // Region-scoped welded-vertex bounded multi-source Dijkstra geodesic
  // distance from shared region seams (SciPy csgraph._shortest_path, BSD
  // 3-Clause; Du et al. SCA 2024 eq. 7; Müller et al. CVPR 2021). Uses open-
  // addressed integer spatial hashing (zero strings) and returns `null` for
  // disconnected region pairs (no shared mesh edges -> geodesic = +Infinity).
  const geodesicCache: Map<number, Map<number, number> | null> = new Map();
  function geodesicToPartner(
    selfR: number,
    partnerR: number,
  ): Map<number, number> | null {
    const key: number = selfR * regionCount + partnerR;
    if (geodesicCache.has(key)) return geodesicCache.get(key)!;
    const indices: ArrayLike<number> | null | undefined = input.indices;
    if (indices === undefined || indices === null || indices.length < 3) {
      geodesicCache.set(key, null);
      return null;
    }
    const vr: ArrayLike<number> = input.vertexRegions;
    const pos: ArrayLike<number> = input.restPositions;
    const maxDist: number = Math.max(
      0.04,
      2 * Math.max(regions[selfR]!.radius, regions[partnerR]!.radius),
    );
    // Collect seam-crossing edges between `selfR` and `partnerR` first.
    const seamU: number[] = [];
    const seamD: number[] = [];
    for (let t: number = 0; t < indices.length; t += 3) {
      const a: number = indices[t]!;
      const b: number = indices[t + 1]!;
      const c: number = indices[t + 2]!;
      if (vr[a] === vr[b] && vr[b] === vr[c]) continue;
      for (const [u, w] of [
        [a, b],
        [b, a],
        [b, c],
        [c, b],
        [c, a],
        [a, c],
      ] as const) {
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
      }
    }
    if (seamU.length === 0) {
      geodesicCache.set(key, null);
      return null;
    }

    // Weld only vertices belonging to `selfR` (1 micrometre tolerance) using
    // an open-addressed integer hash table (zero string allocations).
    const selfMembers: Int32Array = lists[selfR]!;
    let pCap: number = 16;
    while (pCap < selfMembers.length * 2) pCap <<= 1;
    const pMask: number = pCap - 1;
    const pSlots: Int32Array = new Int32Array(pCap).fill(-1);
    const physQX: Int32Array = new Int32Array(selfMembers.length);
    const physQY: Int32Array = new Int32Array(selfMembers.length);
    const physQZ: Int32Array = new Int32Array(selfMembers.length);
    const vToLocalPhys: Map<number, number> = new Map();
    let physCount: number = 0;
    for (let i: number = 0; i < selfMembers.length; ++i) {
      const v: number = selfMembers[i]!;
      const qx: number = Math.round(pos[3 * v]! * 1e6);
      const qy: number = Math.round(pos[3 * v + 1]! * 1e6);
      const qz: number = Math.round(pos[3 * v + 2]! * 1e6);
      let slot: number =
        (Math.imul(qx, 73856093) ^
          Math.imul(qy, 19349663) ^
          Math.imul(qz, 83492791)) &
        pMask;
      let id: number = -1;
      for (;;) {
        const cur: number = pSlots[slot]!;
        if (cur === -1) {
          id = physCount++;
          physQX[id] = qx;
          physQY[id] = qy;
          physQZ[id] = qz;
          pSlots[slot] = id;
          break;
        }
        if (physQX[cur] === qx && physQY[cur] === qy && physQZ[cur] === qz) {
          id = cur;
          break;
        }
        slot = (slot + 1) & pMask;
      }
      vToLocalPhys.set(v, id);
    }

    // Build adjacency only over triangles inside `selfR`.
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
      const pa: number = vToLocalPhys.get(a)!;
      const pb: number = vToLocalPhys.get(b)!;
      const pc: number = vToLocalPhys.get(c)!;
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
    const pop = (): [number, number] => {
      const p: number = heapP[0]!;
      const d: number = heapD[0]!;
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
      return [p, d];
    };
    for (let i: number = 0; i < seamU.length; ++i) {
      const pu: number = vToLocalPhys.get(seamU[i]!)!;
      const d: number = seamD[i]!;
      if (d < physDist[pu]!) {
        physDist[pu] = d;
        push(pu, d);
      }
    }
    while (heapP.length > 0) {
      const [pu, du] = pop();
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
      const d: number = physDist[vToLocalPhys.get(v)!]!;
      if (d < maxDist) distByVert.set(v, d);
    }
    geodesicCache.set(key, distByVert);
    return distByVert;
  }
  // The compact field has no support beyond its region's box. Use the same
  // gate at rest and in the pose, including when the region is far away.
  lists.forEach((list: Int32Array, self: number): void => {
    for (const v of list) {
      const x: number = input.restPositions[3 * v]!;
      const y: number = input.restPositions[3 * v + 1]!;
      const z: number = input.restPositions[3 * v + 2]!;
      let peak: number = 0;
      for (const r of partners[self]!)
        peak = Math.max(peak, grids[r]!(x, y, z));
      restExcess[v] = peak - grids[self]!(x, y, z);
    }
  });
  return { members: lists, instantiate };

  function instantiate(): IImplicitProjector {
    const active: number[][] = regions.map((): number[] => []);
    const needed: number[] = [];
    const by: number[] = [];
    const invaders: number[] = [];
    const slopeOf: Float64Array = new Float64Array(3);
    const hitInfo: Float64Array = new Float64Array(4);
    const surfaceReady: Uint8Array = new Uint8Array(regionCount);
    const surfaces: (IRegionSurfaceQuery | null)[] = new Array<
      IRegionSurfaceQuery | null
    >(regionCount).fill(null);
    function surfaceOf(r: number): IRegionSurfaceQuery | null {
      if (surfaceReady[r]) return surfaces[r]!;
      surfaceReady[r] = 1;
      const factory: (() => IRegionSurfaceQuery) | null = surfaceFactoryOf(r);
      const surface: IRegionSurfaceQuery | null = factory?.() ?? null;
      surfaces[r] = surface;
      return surface;
    }
    const refitted: Uint8Array = new Uint8Array(regionCount);
    // The rigid carry of each region from rest to the pose, identity until the
    // first pose.
    const turns: IAutoMovieQuaternion[] = regions.map(
      (): IAutoMovieQuaternion => ({ x: 0, y: 0, z: 0, w: 1 }),
    );
    const shifts: Float64Array = new Float64Array(3 * regionCount);
    const posedBounds: Float64Array = new Float64Array(6 * regionCount);
    const gradient: Float64Array = new Float64Array(3);

    /** Field of region `r` at posed `x`, its posed gradient into `out`. */
    function fieldAt(
      r: number,
      x: number,
      y: number,
      z: number,
      out: Float64Array,
    ): number {
      const q: IAutoMovieQuaternion = turns[r]!;
      // Back to rest: conj(q) (x - t).
      const px: number = x - shifts[3 * r]!;
      const py: number = y - shifts[3 * r + 1]!;
      const pz: number = z - shifts[3 * r + 2]!;
      rotate(-q.x, -q.y, -q.z, q.w, px, py, pz, point);
      const value: number = grids[r]!(point[0]!, point[1]!, point[2]!, gradient);
      rotate(q.x, q.y, q.z, q.w, gradient[0]!, gradient[1]!, gradient[2]!, out);
      return value;
    }
    const point: Float64Array = new Float64Array(3);
    const own: Float64Array = new Float64Array(3);
    const other: Float64Array = new Float64Array(3);

    /**
     * `d(x) = F(x) - f_self(x)` over the invading regions `by`, its gradient
     * into `out`.
     */
    const excess = (
      self: number,
      by: readonly number[],
      x: number,
      y: number,
      z: number,
      out: Float64Array,
    ): number => {
      let highest: number = -Infinity;
      for (const r of by) {
        const value: number = fieldAt(r, x, y, z, other);
        if (value > highest) {
          highest = value;
          out.set(other);
        }
      }
      const mine: number = fieldAt(self, x, y, z, own);
      out[0] = out[0]! - own[0]!;
      out[1] = out[1]! - own[1]!;
      out[2] = out[2]! - own[2]!;
      return highest - mine;
    };

    // A field's compact support extends into free space. Its bisector with
    // another field can therefore cut the skinned surface before contact.
    // Test the skinned members against the three axes carried by each region.
    // A gap wider than both margins on any one axis separates the two skins.
    // Derived from FCL's k-DOP interval overlap test:
    // https://github.com/flexible-collision-library/fcl/blob/be0f1b9b7ef219cecf5f5611c5a79e8577580e13/include/fcl/math/bv/kDOP-inl.h
    const slabs: Float64Array = new Float64Array(6 * regionCount);
    const bounded: Uint8Array = new Uint8Array(regionCount);
    const candidates: number[][] = regions.map((): number[] => []);
    const gap: number = 2 * clearance;

    /** Both parts use the same origin, so their common translation cancels. */
    function onAxes(
      q: IAutoMovieQuaternion,
      positions: ArrayLike<number>,
      v: number,
    ): void {
      rotate(
        -q.x,
        -q.y,
        -q.z,
        q.w,
        positions[3 * v]!,
        positions[3 * v + 1]!,
        positions[3 * v + 2]!,
        point,
      );
    }

    function bound(r: number, positions: ArrayLike<number>): void {
      const q: IAutoMovieQuaternion = turns[r]!;
      const start: number = 6 * r;
      slabs.fill(Infinity, start, start + 3);
      slabs.fill(-Infinity, start + 3, start + 6);
      for (const v of lists[r]!) {
        onAxes(q, positions, v);
        for (let k: number = 0; k < 3; ++k) {
          const i: number = start + k;
          slabs[i] = Math.min(slabs[i]!, point[k]!);
          slabs[i + 3] = Math.max(slabs[i + 3]!, point[k]!);
        }
      }
      for (let i: number = start; i < start + 3; ++i) {
        slabs[i] = slabs[i]! - gap;
        slabs[i + 3] = slabs[i + 3]! + gap;
      }
    }

    /** Each set bit denotes a plane all members so far lie outside. */
    function separates(
      frame: number,
      test: number,
      positions: ArrayLike<number>,
    ): boolean {
      // A field-only obstacle has no skinned samples to rule out contact.
      if (!lists[frame]!.length || !lists[test]!.length) return false;
      if (!bounded[frame]) {
        bound(frame, positions);
        bounded[frame] = 1;
      }
      const q: IAutoMovieQuaternion = turns[frame]!;
      let outside: number = 0b111111;
      for (const v of lists[test]!) {
        onAxes(q, positions, v);
        for (let k: number = 0; k < 3; ++k) {
          const i: number = 6 * frame + k;
          if (point[k]! >= slabs[i]!) outside &= ~(1 << k);
          if (point[k]! <= slabs[i + 3]!) outside &= ~(1 << (3 + k));
        }
        if (outside === 0) return false;
      }
      return true;
    }

    const overlap = (a: number, b: number): boolean => {
      for (let k: number = 0; k < 3; ++k)
        if (
          posedBounds[6 * a + 3 + k]! < posedBounds[6 * b + k]! ||
          posedBounds[6 * b + 3 + k]! < posedBounds[6 * a + k]!
        )
          return false;
      return true;
    };

    const place = (posedBones: readonly IAutoMovieResolvedBone[]): boolean => {
      for (const r of needed) active[r]!.length = 0;
      needed.length = 0;
      for (let r: number = 0; r < regionCount; ++r) {
        if (partners[r]!.length === 0) continue;
        const rest: IAutoMovieResolvedBone = restBones[carriers[r]!]!;
        const posed: IAutoMovieResolvedBone = posedBones[carriers[r]!]!;
        const q: IAutoMovieQuaternion = multiply(
          posed.worldRotation,
          conjugate(rest.worldRotation),
        );
        turns[r] = q;
        rotate(
          q.x,
          q.y,
          q.z,
          q.w,
          rest.worldPosition.x,
          rest.worldPosition.y,
          rest.worldPosition.z,
          point,
        );
        shifts[3 * r] = posed.worldPosition.x - point[0]!;
        shifts[3 * r + 1] = posed.worldPosition.y - point[1]!;
        shifts[3 * r + 2] = posed.worldPosition.z - point[2]!;
        const box: readonly number[] = regions[r]!.bounds;
        posedBounds.fill(Infinity, 6 * r, 6 * r + 3);
        posedBounds.fill(-Infinity, 6 * r + 3, 6 * r + 6);
        for (let corner: number = 0; corner < 8; ++corner) {
          rotate(
            q.x,
            q.y,
            q.z,
            q.w,
            box[corner & 1 ? 3 : 0]!,
            box[corner & 2 ? 4 : 1]!,
            box[corner & 4 ? 5 : 2]!,
            point,
          );
          for (let k: number = 0; k < 3; ++k) {
            const value: number = point[k]! + shifts[3 * r + k]!;
            posedBounds[6 * r + k] = Math.min(posedBounds[6 * r + k]!, value);
            posedBounds[6 * r + 3 + k] = Math.max(
              posedBounds[6 * r + 3 + k]!,
              value,
            );
          }
        }
      }

      for (const [a, b] of pairs) {
        if (!overlap(a, b)) continue;
        if (active[a]!.length === 0) needed.push(a);
        if (active[b]!.length === 0) needed.push(b);
        active[a]!.push(b);
        active[b]!.push(a);
      }
      return needed.length !== 0;
    };

    const project = (
      positions: ArrayLike<number>,
    ): AutoMovieEngineImplicitSkinning.IProjection => {
      const moved: number[] = [];
      const displacement: number[] = [];

      for (const r of needed) {
        candidates[r]!.length = 0;
        bounded[r] = 0;
        refitted[r] = 0;
      }
      for (const a of needed)
        for (const b of active[a]!) {
          if (b < a || separates(a, b, positions) || separates(b, a, positions))
            continue;
          candidates[a]!.push(b);
          candidates[b]!.push(a);
        }
      for (const self of needed) {
        if (candidates[self]!.length === 0) continue;
        // Pass 1: evaluate geometric signed distance and rest-relative PBD
        // depth on vertices passing the implicit crease pre-check, keeping
        // candidate entries in strictly increasing vertex order.
        const activeEntries: {
          v: number;
          x0: number;
          y0: number;
          z0: number;
          invaders: number[];
          cap: number;
          budget: number;
        }[] = [];
        const entryByVert: Map<number, number> = new Map();
        const directDepthByPartner: Map<number, Map<number, number>> = new Map();
        const rimExtByPartner: Map<number, Map<number, number>> = new Map();

        for (const v of lists[self]!) {
          const rest: number = restExcess[v]!;
          const x0: number = positions[3 * v]!;
          const y0: number = positions[3 * v + 1]!;
          const z0: number = positions[3 * v + 2]!;
          by.length = 0;
          for (const r of candidates[self]!) {
            if (!contains(posedBounds, 6 * r, x0, y0, z0)) continue;
            by.push(r);
          }
          if (by.length === 0) continue;
          // Fast implicit pre-check before touching posed surface BVHs.
          const d0: number = excess(self, by, x0, y0, z0, slopeOf);
          const norm20: number =
            slopeOf[0]! * slopeOf[0]! +
            slopeOf[1]! * slopeOf[1]! +
            slopeOf[2]! * slopeOf[2]!;
          if (!(norm20 > 0)) continue;
          const norm0: number = Math.sqrt(norm20);
          if (!(d0 - Math.max(rest, -clearance * norm0) > 0)) continue;

          invaders.length = 0;
          let cap: number = Infinity;
          let budget: number = 0;
          const rx0: number = input.restPositions[3 * v]!;
          const ry0: number = input.restPositions[3 * v + 1]!;
          const rz0: number = input.restPositions[3 * v + 2]!;
          let hasRim: boolean = false;
          for (const r of by) {
            const surface: IRegionSurfaceQuery | null = surfaceOf(r);
            if (surface === null) {
              invaders.push(r);
              cap = Math.min(cap, regions[r]!.radius / 4);
              budget = Infinity;
              continue;
            }
            if (!refitted[r]) {
              surface.refit(positions);
              refitted[r] = 1;
            }
            const signed: number = surface.signedDistance(
              x0,
              y0,
              z0,
              positions,
              (qx: number, qy: number, qz: number, out: Float64Array): number =>
                fieldAt(r, qx, qy, qz, out),
              hitInfo,
            );
            const isCapHit: boolean = hitInfo[3]! > 0.5;
            const geoMap: Map<number, number> | null = geodesicToPartner(
              self,
              r,
            );
            if (!(signed < clearance)) {
              if (
                geoMap === null &&
                input.indices !== undefined &&
                input.indices !== null
              ) {
                let rimMap: Map<number, number> | undefined =
                  rimExtByPartner.get(r);
                if (rimMap === undefined) {
                  rimMap = new Map();
                  rimExtByPartner.set(r, rimMap);
                }
                rimMap.set(v, signed - clearance);
                hasRim = true;
              }
              continue;
            }
            const restSurface: IRegionSurfaceQuery | null = restSurfaceOf(r);
            const signedRest: number =
              restSurface === null
                ? Infinity
                : restSurface.signedDistance(
                    rx0,
                    ry0,
                    rz0,
                    input.restPositions,
                    (
                      qx: number,
                      qy: number,
                      qz: number,
                      out: Float64Array,
                    ): number => grids[r]!(qx, qy, qz, out),
                  );
            const pbdDepth: number = Math.min(clearance, signedRest) - signed;
            if (!(pbdDepth > 0)) continue;
            // Seam-connected regions share joint skinning blends, so a flexed
            // vertex can drift off its rigid carrier field `f_self`; bound its
            // Newton march by rest-relative PBD depth, rest-relative partner
            // implicit interior depth (`f_r >= 0.5`, which also rejects empty
            // air behind non-planar cut-rim cap lids), and half its rest
            // geodesic distance to the seam (`0.5 * g_rest`). Disconnected
            // regions (`geoMap === null`) ride independent carriers where
            // Vaillant's crease `f_r = f_self` is already bounded on real skin;
            // gate only synthetic cut-rim cap lids (`isCapHit`) by the
            // partner's implicit interior depth.
            const needsFieldBound: boolean = geoMap !== null || isCapHit;
            let localBudget: number = needsFieldBound ? pbdDepth : Infinity;
            if (needsFieldBound) {
              const fp: number = fieldAt(r, x0, y0, z0, other);
              const gpLen: number = Math.hypot(other[0]!, other[1]!, other[2]!);
              const fpRest: number = grids[r]!(rx0, ry0, rz0, own);
              const gpRestLen: number = Math.hypot(own[0]!, own[1]!, own[2]!);
              const sdField: number =
                gpLen > 1e-12
                  ? (0.5 - fp) / gpLen
                  : fp >= 0.5
                    ? -Infinity
                    : Infinity;
              const sdFieldRest: number =
                gpRestLen > 1e-12
                  ? (0.5 - fpRest) / gpRestLen
                  : fpRest >= 0.5
                    ? -Infinity
                    : Infinity;
              const fieldDepth: number =
                Math.min(clearance, sdFieldRest) - sdField;
              localBudget = Math.min(localBudget, fieldDepth);
            }
            if (geoMap !== null) {
              const gDist: number | undefined = geoMap.get(v);
              if (gDist !== undefined)
                localBudget = Math.min(localBudget, 0.5 * gDist);
            }
            if (!(localBudget > 0)) continue;
            if (
              geoMap === null &&
              input.indices !== undefined &&
              input.indices !== null
            ) {
              let dirMap: Map<number, number> | undefined =
                directDepthByPartner.get(r);
              if (dirMap === undefined) {
                dirMap = new Map();
                directDepthByPartner.set(r, dirMap);
              }
              dirMap.set(v, pbdDepth);
            }
            invaders.push(r);
            cap = Math.min(cap, regions[r]!.radius / 4);
            if (localBudget > budget) budget = localBudget;
          }
          if (invaders.length > 0 || hasRim) {
            entryByVert.set(v, activeEntries.length);
            activeEntries.push({
              v,
              x0,
              y0,
              z0,
              invaders: invaders.slice(),
              cap,
              budget,
            });
          }
        }

        // Pass 2 (coarse-mesh edge-corner resolution): when a triangle of
        // `self` has one vertex `u` directly inside partner `r` (`pbdDepth(u)`)
        // and an adjacent vertex `w` just outside (`ext = signed(w) - clearance`)
        // that already passed `d0 > 0`, the edge chord can still slice a corner
        // of `r`. Propagate the C0-continuous residual depth `pbdDepth(u) - ext`
        // (vanishing smoothly at both `pbdDepth(u) -> 0` and `ext -> pbdDepth`).
        if (directDepthByPartner.size > 0 && rimExtByPartner.size > 0) {
          const selfTris: Int32Array | null = regionTrisOf(self);
          if (selfTris !== null && selfTris.length > 0) {
            for (const [r, rimMap] of rimExtByPartner) {
              const dirMap: Map<number, number> | undefined =
                directDepthByPartner.get(r);
              if (dirMap === undefined || dirMap.size === 0) continue;
              const geoMap: Map<number, number> | null = geodesicToPartner(
                self,
                r,
              );
              const rCap: number = regions[r]!.radius / 4;
              for (let t: number = 0; t < selfTris.length; t += 3) {
                const a: number = selfTris[t]!;
                const b: number = selfTris[t + 1]!;
                const c: number = selfTris[t + 2]!;
                const da: number = dirMap.get(a) ?? 0;
                const db: number = dirMap.get(b) ?? 0;
                const dc: number = dirMap.get(c) ?? 0;
                const peak: number = Math.max(da, db, dc);
                if (!(peak > 0)) continue;
                for (const w of [a, b, c]) {
                  const ext: number | undefined = rimMap.get(w);
                  if (ext === undefined) continue;
                  let edgeBudget: number = peak - ext;
                  if (!(edgeBudget > 0)) continue;
                  if (geoMap !== null) {
                    const gDist: number | undefined = geoMap.get(w);
                    if (gDist !== undefined)
                      edgeBudget = Math.min(edgeBudget, 0.5 * gDist);
                  }
                  if (!(edgeBudget > 0)) continue;
                  const entry = activeEntries[entryByVert.get(w)!]!;
                  if (!entry.invaders.includes(r)) entry.invaders.push(r);
                  if (rCap < entry.cap) entry.cap = rCap;
                  if (edgeBudget > entry.budget) entry.budget = edgeBudget;
                }
              }
            }
          }
        }

        // Pass 3: Newton march on every active vertex bounded by `budget`.
        for (const entry of activeEntries) {
          if (entry.invaders.length === 0 || !(entry.budget > 0)) continue;
          const v: number = entry.v;
          const rest: number = restExcess[v]!;
          const x0: number = entry.x0;
          const y0: number = entry.y0;
          const z0: number = entry.z0;
          const cap: number = entry.cap;
          let x: number = x0;
          let y: number = y0;
          let z: number = z0;
          let remaining: number = entry.budget;
          for (
            let step: number = 0;
            step < ITERATIONS && remaining > CONVERGED;
            ++step
          ) {
            const d: number = excess(self, entry.invaders, x, y, z, slopeOf);
            const gx: number = slopeOf[0]!;
            const gy: number = slopeOf[1]!;
            const gz: number = slopeOf[2]!;
            const norm2: number = gx * gx + gy * gy + gz * gz;
            if (!(norm2 > 0)) break;
            // Newton's step on d down to the larger of its rest value and
            // `clearance` short of the crease, bounded by per-step cap and
            // remaining geometric penetration budget.
            const norm: number = Math.sqrt(norm2);
            const target: number = d - Math.max(rest, -clearance * norm);
            if (!(target > 0)) break;
            let length: number = target / norm;
            if (length > cap) length = cap;
            if (length > remaining) length = remaining;
            const scale: number = length / norm;
            x -= scale * gx;
            y -= scale * gy;
            z -= scale * gz;
            remaining -= length;
            if (length < CONVERGED) break;
          }
          if (x === x0 && y === y0 && z === z0) continue;
          moved.push(v);
          displacement.push(x - x0, y - y0, z - z0);
        }
      }
      const order: number[] = moved
        .map((_: number, index: number): number => index)
        .sort((i: number, j: number): number => moved[i]! - moved[j]!);
      const vertices: Int32Array = new Int32Array(order.length);
      const result: Float64Array = new Float64Array(3 * order.length);
      order.forEach((index: number, at: number): void => {
        vertices[at] = moved[index]!;
        result[3 * at] = displacement[3 * index]!;
        result[3 * at + 1] = displacement[3 * index + 1]!;
        result[3 * at + 2] = displacement[3 * index + 2]!;
      });
      return { vertices, shifts: result };
    };
    return { place, needed, project };
  }

  function contains(
    bounds: ArrayLike<number>,
    offset: number,
    x: number,
    y: number,
    z: number,
  ): boolean {
    return (
      x >= bounds[offset]! &&
      x <= bounds[offset + 3]! &&
      y >= bounds[offset + 1]! &&
      y <= bounds[offset + 4]! &&
      z >= bounds[offset + 2]! &&
      z <= bounds[offset + 5]!
    );
  }

  function rotate(
    qx: number,
    qy: number,
    qz: number,
    qw: number,
    px: number,
    py: number,
    pz: number,
    out: Float64Array,
  ): void {
    const tx: number = 2 * (qy * pz - qz * py);
    const ty: number = 2 * (qz * px - qx * pz);
    const tz: number = 2 * (qx * py - qy * px);
    out[0] = px + qw * tx + (qy * tz - qz * ty);
    out[1] = py + qw * ty + (qz * tx - qx * tz);
    out[2] = pz + qw * tz + (qx * ty - qy * tx);
  }

  function conjugate(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
  }

  function multiply(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion {
    return {
      x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
      y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
      z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
      w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    };
  }
}
