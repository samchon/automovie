import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import { upperSum } from "../shape-separation/upperSum";
import type { IImplicitContactRings } from "./IImplicitContactRings";
import type { IImplicitProjector } from "./IImplicitProjector";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IPreparedImplicitContact } from "./IPreparedImplicitContact";
import type { IRegionClusters } from "./IRegionClusters";
import type { IRegionPlacement } from "./IRegionPlacement";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { buildImplicitContactRings } from "./buildImplicitContactRings";
import { clusterRegionMembers } from "./clusterRegionMembers";
import { collectImplicitMembers } from "./collectImplicitMembers";
import { holdImplicitOrientation } from "./holdImplicitOrientation";
import { measureRegionOverlap } from "./measureRegionOverlap";
import { packImplicitProjection } from "./packImplicitProjection";
import { prepareImplicitContactSmoothing } from "./prepareImplicitContactSmoothing";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";
import { prepareRegionPlacement } from "./prepareRegionPlacement";
import { weldImplicitRegionVertices } from "./weldImplicitRegionVertices";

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
 * move grows continuously from zero. Indexed regions stop short of a face
 * reversal even if deep penetration remains. This covers faces whose corners
 * all belong to the posed regions, including their joins. `short` of the projection states
 * how far a vertex then stays from its push. The result depends on the pose
 * alone.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the overlap test
 * of k-DOP intervals
 * @param input.clearance Each side's gap to the crease, metres.
 * @param shared Optional pre-built mesh index; when preparing several joint
 *   contacts over one mesh, sharing one index computes each pair-independent
 *   query (rest fields, watertight surfaces, region triangles, seam
 *   geodesics) once. All queries are pure functions of the mesh, so results
 *   are bit-identical with or without sharing.
 * @returns The member lists and an independent projector per instance.
 */
export function prepareImplicitRegions(
  input: AutoMovieGeometryImplicitSkinning.IContactInput,
  shared?: IImplicitRegionIndex,
): IPreparedImplicitContact {
  const { regions, carriers, restBones, pairs, clearance, deviation = DRAWN_DEVIATION } = input;
  /**
   * A step below a thousandth of the deviation of the sampled fields ends the
   * march, a micrometre by default. The fields place the crease no nearer than
   * that deviation, so what a further step adds is lost in it. With a depth, every
   * longer step is taken off the way that is left. Without one, every step takes at
   * least a quarter of what its slope promises off the excess, which has a least
   * value. So no place comes twice, and a way that leads down no more ends.
   */
  const CONVERGED: number = deviation / 1000;
  const FALL: number = 1 / 4;
  if (clearance < 0)
    throw new Error("Implicit contact needs a nonnegative clearance.");
  const regionCount: number = regions.length;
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

  // Pair-independent queries (rest fields, watertight surfaces, region
  // triangles, seam geodesics, the weld) are pure functions of the mesh; a
  // caller preparing several joint contacts over one mesh may share one
  // index so each shared query is computed once, bit-identically.
  const index: IImplicitRegionIndex =
    shared ??
    prepareImplicitRegionIndex({
      regions,
      restPositions: input.restPositions,
      vertexRegions: input.vertexRegions,
      indices: input.indices,
      restNormals: input.restNormals,
      deviation,
    });

  // Preserve the pair mask even when the shared index covers the whole mesh.
  // Custom indexes without a membership query still use the same ordering.
  let fallback: Int32Array[] | undefined;
  const lists: Int32Array[] = partners.map(
    (by: number[], r: number): Int32Array => {
      if (by.length === 0) return new Int32Array(0);
      if (index.membersOf) return index.membersOf(r);
      fallback ??= collectImplicitMembers(input.vertexRegions, regionCount);
      return fallback[r]!;
    },
  );

  // Skin moves little within a neighbourhood, so one certificate can free all of
  // its vertices from a partner at once. Leaf cluster size (32 vertices,
  // dimensionless count across any mesh scale) bounds cluster ball radii while
  // keeping per-cluster certificate checks sub-linear.
  const clusters: (IRegionClusters | undefined)[] = [];
  const CLUSTER_LIMIT: number = 32;

  // Each directed seam depends on rest topology and shape, never on pose.
  // Keep null for disconnected regions and leave untouched pairs unprepared.
  const seams: (Float64Array | null | undefined)[][] =
    regions.map((): (Float64Array | null | undefined)[] => []);
  /** Half the distance of each listed vertex from the seam, in the list's order. */
  function seamOf(self: number, r: number): Float64Array | null {
    const distances: ReadonlyMap<number, number> | null = index.geodesicToPartner(
      self,
      r,
    );
    if (distances === null) return null;
    if (order === undefined) {
      order = new Int32Array(input.vertexRegions.length);
      for (const list of lists)
        for (let i: number = 0; i < list.length; ++i) order[list[i]!] = i;
    }
    const seam: Float64Array = new Float64Array(lists[self]!.length).fill(
      Infinity,
    );
    for (const [v, distance] of distances) seam[order[v]!] = 0.5 * distance;
    return seam;
  }
  /** Each vertex's place in its region's list. */
  let order: Int32Array | undefined;

  // The compact field has no support beyond its region's box. Use the same
  // gate at rest and in the pose, including when the region is far away. A pose
  // meets few vertices, so each is measured when one first asks. The grids hold
  // their own copies of the fields from here on.
  const grids: (ReturnType<IImplicitRegionIndex["gridOf"]> | null)[] = partners.map(
    (
      by: number[],
      r: number,
    ): ReturnType<IImplicitRegionIndex["gridOf"]> | null =>
      by.length === 0 ? null : index.gridOf(r),
  );
  const restExcess: Float64Array = new Float64Array(input.vertexRegions.length);
  const measured: Uint8Array = new Uint8Array(restExcess.length);
  function restExcessOf(self: number, v: number): number {
    if (measured[v]) return restExcess[v]!;
    const x: number = input.restPositions[3 * v]!;
    const y: number = input.restPositions[3 * v + 1]!;
    const z: number = input.restPositions[3 * v + 2]!;
    let peak: number = 0;
    for (const r of partners[self]!) peak = Math.max(peak, grids[r]!(x, y, z));
    const excess: number = peak - grids[self]!(x, y, z);
    measured[v] = 1;
    restExcess[v] = excess;
    return excess;
  }
  // Pose-invariant rest queries of `(v, r)`, each filled when a pose first
  // needs it: the partner field's distance at rest, which costs one grid
  // read, and the signed distance to the partner's watertight surface.
  const restFields: Map<number, number> = new Map();
  const restDistances: Map<number, number> = new Map();
  return { members: lists, instantiate };

  function instantiate(): IImplicitProjector {
    const active: number[][] = regions.map((): number[] => []);
    const needed: number[] = [];
    /** The partners whose field box holds the vertex in turn, the first ones. */
    const by: Int32Array = new Int32Array(regionCount);
    /** Where each vertex's displacement starts in `moves`, zero for an unmoved vertex. */
    const placed: Int32Array = new Int32Array(restExcess.length);
    const invaders: number[] = [];
    const moves: number[] = [0, 0, 0];
    const activeVerts: number[] = [];
    const emittedVerts: number[] = [];
    const pushed: number[] = [];
    const budgets: number[] = [];
    const triangles: number[] = [];
    /** How far a vertex of the last projection stays short of its push. */
    let short: number = 0;
    type ContactSmoother = ReturnType<typeof prepareImplicitContactSmoothing>;
    const smoothers: (ContactSmoother | null | undefined)[] = new Array<
      ContactSmoother | null | undefined
    >(regionCount).fill(undefined);
    let localWeld: Int32Array | undefined;
    function smootherOf(
      r: number,
      tris: Int32Array | null,
    ): ContactSmoother | null {
      const cached: ContactSmoother | null | undefined = smoothers[r];
      if (cached !== undefined) return cached;
      if (tris === null || tris.length === 0) {
        smoothers[r] = null;
        return null;
      }
      const rings: IImplicitContactRings | null =
        index.regionRingsOf !== undefined
          ? index.regionRingsOf(r)
          : buildImplicitContactRings(
              input.restPositions,
              lists[r]!,
              tris,
              (localWeld ??= weldImplicitRegionVertices(
                input.restPositions,
                input.vertexRegions.length,
              )),
            );
      const built: ContactSmoother | null =
        rings === null ? null : prepareImplicitContactSmoothing(rings);
      smoothers[r] = built;
      return built;
    }
    // The fourth coordinate holds the partner field before subtracting self.
    const slopeOf: Float64Array = new Float64Array(4);
    const surfaceReady: Uint8Array = new Uint8Array(regionCount);
    const surfaces: (IRegionSurfaceQuery | null)[] = new Array<
      IRegionSurfaceQuery | null
    >(regionCount).fill(null);
    function surfaceOf(r: number): IRegionSurfaceQuery | null {
      if (surfaceReady[r]) return surfaces[r]!;
      surfaceReady[r] = 1;
      const factory: (() => IRegionSurfaceQuery) | null =
        index.surfaceFactoryOf(r);
      const surface: IRegionSurfaceQuery | null = factory?.() ?? null;
      surfaces[r] = surface;
      return surface;
    }
    const refitted: Uint8Array = new Uint8Array(regionCount);
    const placement: IRegionPlacement = prepareRegionPlacement({ regions, carriers, restBones });
    const { turns: rotMat, shifts, bounds: posedBounds } = placement;
    const gradient: Float64Array = new Float64Array(3);

    /** Field of region `r` at posed `x`, its posed gradient into `out`. */
    function fieldAt(
      r: number,
      x: number,
      y: number,
      z: number,
      out: Float64Array,
    ): number {
      const sOff: number = 3 * r;
      const px: number = x - shifts[sOff]!;
      const py: number = y - shifts[sOff + 1]!;
      const pz: number = z - shifts[sOff + 2]!;
      const m: number = 9 * r;
      const m0: number = rotMat[m]!;
      const m1: number = rotMat[m + 1]!;
      const m2: number = rotMat[m + 2]!;
      const m3: number = rotMat[m + 3]!;
      const m4: number = rotMat[m + 4]!;
      const m5: number = rotMat[m + 5]!;
      const m6: number = rotMat[m + 6]!;
      const m7: number = rotMat[m + 7]!;
      const m8: number = rotMat[m + 8]!;
      // Back to rest: R^T (x - t).
      const value: number = grids[r]!(
        m0 * px + m3 * py + m6 * pz,
        m1 * px + m4 * py + m7 * pz,
        m2 * px + m5 * py + m8 * pz,
        gradient,
      );
      const gx: number = gradient[0]!;
      const gy: number = gradient[1]!;
      const gz: number = gradient[2]!;
      out[0] = m0 * gx + m1 * gy + m2 * gz;
      out[1] = m3 * gx + m4 * gy + m5 * gz;
      out[2] = m6 * gx + m7 * gy + m8 * gz;
      return value;
    }
    const own: Float64Array = new Float64Array(3);
    const other: Float64Array = new Float64Array(3);

    // Stable query callbacks: `signedDistance` consumes its field callback
    // synchronously, so one closure per frame reading the region cell
    // replaces two fresh arrow closures per vertex per partner.
    let callbackRegion: number = 0;
    const posedFieldAt = (
      qx: number,
      qy: number,
      qz: number,
      out: Float64Array,
    ): number => fieldAt(callbackRegion, qx, qy, qz, out);
    const restFieldAt = (
      qx: number,
      qy: number,
      qz: number,
      out: Float64Array,
    ): number => grids[callbackRegion]!(qx, qy, qz, out);

    function restFieldOf(v: number, r: number): number {
      const key: number = v * regionCount + r;
      let distance: number | undefined = restFields.get(key);
      if (distance === undefined) {
        const value: number = grids[r]!(
          input.restPositions[3 * v]!,
          input.restPositions[3 * v + 1]!,
          input.restPositions[3 * v + 2]!,
          own,
        );
        distance = fieldDistance(value, own[0]!, own[1]!, own[2]!);
        restFields.set(key, distance);
      }
      return distance;
    }
    function restDistanceOf(v: number, r: number): number {
      const key: number = v * regionCount + r;
      let distance: number | undefined = restDistances.get(key);
      if (distance === undefined) {
        callbackRegion = r;
        distance = index.restSurfaceOf(r)?.signedDistance(
          input.restPositions[3 * v]!,
          input.restPositions[3 * v + 1]!,
          input.restPositions[3 * v + 2]!,
          input.restPositions,
          restFieldAt,
        ) ?? Infinity;
        restDistances.set(key, distance);
      }
      return distance;
    }

    /**
     * `d(x) = F(x) - f_self(x)` over the first `count` invading regions of `by`,
     * its gradient into `out`.
     */
    const excess = (
      self: number,
      by: ArrayLike<number>,
      count: number,
      x: number,
      y: number,
      z: number,
      out: Float64Array,
    ): number => {
      let highest: number = -Infinity;
      for (let i: number = 0; i < count; ++i) {
        const value: number = fieldAt(by[i]!, x, y, z, other);
        if (value > highest) {
          highest = value;
          out[0] = other[0]!;
          out[1] = other[1]!;
          out[2] = other[2]!;
        }
      }
      out[3] = highest;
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
    const skinBounds: Float64Array = new Float64Array(6 * regionCount);
    const skinBounded: Uint8Array = new Uint8Array(regionCount);
    const entryIndexOf: Int32Array = new Int32Array(restExcess.length).fill(-1);

    const bounded: Uint8Array = new Uint8Array(regionCount);
    const candidates: number[][] = regions.map((): number[] => []);
    const gap: number = 2 * clearance;

    function ensureSkinBounds(r: number, positions: ArrayLike<number>): void {
      if (skinBounded[r]) return;
      skinBounded[r] = 1;
      const list: Int32Array = lists[r]!;
      let minX: number = Infinity, minY: number = Infinity, minZ: number = Infinity;
      let maxX: number = -Infinity, maxY: number = -Infinity, maxZ: number = -Infinity;
      for (let i: number = 0; i < list.length; ++i) {
        const v3: number = 3 * list[i]!;
        const px: number = positions[v3]!;
        const py: number = positions[v3 + 1]!;
        const pz: number = positions[v3 + 2]!;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      const start: number = 6 * r;
      skinBounds[start] = minX;
      skinBounds[start + 1] = minY;
      skinBounds[start + 2] = minZ;
      skinBounds[start + 3] = maxX;
      skinBounds[start + 4] = maxY;
      skinBounds[start + 5] = maxZ;
    }

    /** World-axis AABB fast reject before OBB local-frame projections. */
    function separatesWorld(
      a: number,
      b: number,
      positions: ArrayLike<number>,
    ): boolean {
      if (!lists[a]!.length || !lists[b]!.length) return false;
      ensureSkinBounds(a, positions);
      ensureSkinBounds(b, positions);
      const ao: number = 6 * a;
      const bo: number = 6 * b;
      return (
        upperSum(skinBounds[ao + 3]!, gap) < skinBounds[bo]! ||
        upperSum(skinBounds[bo + 3]!, gap) < skinBounds[ao]! ||
        upperSum(skinBounds[ao + 4]!, gap) < skinBounds[bo + 1]! ||
        upperSum(skinBounds[bo + 4]!, gap) < skinBounds[ao + 1]! ||
        upperSum(skinBounds[ao + 5]!, gap) < skinBounds[bo + 2]! ||
        upperSum(skinBounds[bo + 5]!, gap) < skinBounds[ao + 2]!
      );
    }

    function bound(r: number, positions: ArrayLike<number>): void {
      const m: number = 9 * r;
      const m0: number = rotMat[m]!;
      const m1: number = rotMat[m + 1]!;
      const m2: number = rotMat[m + 2]!;
      const m3: number = rotMat[m + 3]!;
      const m4: number = rotMat[m + 4]!;
      const m5: number = rotMat[m + 5]!;
      const m6: number = rotMat[m + 6]!;
      const m7: number = rotMat[m + 7]!;
      const m8: number = rotMat[m + 8]!;
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      const list: Int32Array = lists[r]!;
      for (let i: number = 0; i < list.length; ++i) {
        const v3: number = 3 * list[i]!;
        const px: number = positions[v3]!;
        const py: number = positions[v3 + 1]!;
        const pz: number = positions[v3 + 2]!;
        const lx: number = m0 * px + m3 * py + m6 * pz;
        const ly: number = m1 * px + m4 * py + m7 * pz;
        const lz: number = m2 * px + m5 * py + m8 * pz;
        const error = projectionError(px, py, pz);
        minX = Math.min(minX, lx - error);
        maxX = Math.max(maxX, lx + error);
        minY = Math.min(minY, ly - error);
        maxY = Math.max(maxY, ly + error);
        minZ = Math.min(minZ, lz - error);
        maxZ = Math.max(maxZ, lz + error);
      }
      const start: number = 6 * r;
      slabs[start] = -upperSum(-minX, gap);
      slabs[start + 1] = -upperSum(-minY, gap);
      slabs[start + 2] = -upperSum(-minZ, gap);
      slabs[start + 3] = upperSum(maxX, gap);
      slabs[start + 4] = upperSum(maxY, gap);
      slabs[start + 5] = upperSum(maxZ, gap);
    }

    // Three products, two additions and the final endpoint rounding.
    // The columns of a rigid rotation are unit vectors.
    function projectionError(x: number, y: number, z: number): number {
      return 16 * Number.EPSILON * Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) +
        8 * Number.MIN_VALUE;
    }

    /** Each set bit denotes a plane all members so far lie outside. */
    function separates(
      frame: number,
      test: number,
      positions: ArrayLike<number>,
    ): boolean {
      const testList: Int32Array = lists[test]!;
      // A field-only obstacle has no skinned samples to rule out contact.
      if (!lists[frame]!.length || !testList.length) return false;
      if (!bounded[frame]) {
        bound(frame, positions);
        bounded[frame] = 1;
      }
      const m: number = 9 * frame;
      const m0: number = rotMat[m]!;
      const m1: number = rotMat[m + 1]!;
      const m2: number = rotMat[m + 2]!;
      const m3: number = rotMat[m + 3]!;
      const m4: number = rotMat[m + 4]!;
      const m5: number = rotMat[m + 5]!;
      const m6: number = rotMat[m + 6]!;
      const m7: number = rotMat[m + 7]!;
      const m8: number = rotMat[m + 8]!;
      const sOff: number = 6 * frame;
      const s0: number = slabs[sOff]!;
      const s1: number = slabs[sOff + 1]!;
      const s2: number = slabs[sOff + 2]!;
      const s3: number = slabs[sOff + 3]!;
      const s4: number = slabs[sOff + 4]!;
      const s5: number = slabs[sOff + 5]!;
      let outside: number = 0b111111;
      for (let i: number = 0; i < testList.length; ++i) {
        const v3: number = 3 * testList[i]!;
        const px: number = positions[v3]!;
        const py: number = positions[v3 + 1]!;
        const pz: number = positions[v3 + 2]!;
        const lx: number = m0 * px + m3 * py + m6 * pz;
        const ly: number = m1 * px + m4 * py + m7 * pz;
        const lz: number = m2 * px + m5 * py + m8 * pz;
        const error = projectionError(px, py, pz);
        if (lx + error >= s0) outside &= ~1;
        if (lx - error <= s3) outside &= ~8;
        if (ly + error >= s1) outside &= ~2;
        if (ly - error <= s4) outside &= ~16;
        if (lz + error >= s2) outside &= ~4;
        if (lz - error <= s5) outside &= ~32;
        if (outside === 0) return false;
      }
      return true;
    }

    // Per posed neighbourhood of the region in turn: its box, whether each
    // partner may move it, and how many partners may.
    let boxes: Float64Array = new Float64Array(0);
    // Keep field order even if a surface certificate later rules out
    // contact. Such a field still participates in the crease maximum.
    const fields: number[][] = [];
    const remaining: (Set<number> | undefined)[] = [];
    const certified: Uint8Array = new Uint8Array(regionCount);
    const nodes: number[] = [];

    /** Find the leaves of `self` that each candidate's field box reaches. */
    function meetFields(
      self: number,
      { leafOf, left, right }: IRegionClusters,
      positions: ArrayLike<number>,
    ): void {
      const list: Int32Array = lists[self]!;
      const count: number = left.length;
      const against: readonly number[] = candidates[self]!;
      // One leaf holds too few vertices to repay a box or a certificate.
      if (count === 1) {
        remaining[0] = undefined;
        for (const r of against) certified[r] = 1;
        return;
      }
      if (boxes.length < 6 * count) boxes = new Float64Array(6 * count);
      for (let c = 0; c < count; ++c) {
        if (left[c] !== -1) continue;
        fields[c] ??= [];
        fields[c].length = 0;
        remaining[c] = undefined;
      }
      for (let o: number = 0; o < 6 * count; o += 6) {
        boxes.fill(Infinity, o, o + 3);
        boxes.fill(-Infinity, o + 3, o + 6);
      }
      for (let i: number = 0; i < list.length; ++i) {
        const at: number = 3 * list[i]!;
        const o: number = 6 * leafOf[i]!;
        const x: number = positions[at]!;
        const y: number = positions[at + 1]!;
        const z: number = positions[at + 2]!;
        if (x < boxes[o]!) boxes[o] = x;
        if (y < boxes[o + 1]!) boxes[o + 1] = y;
        if (z < boxes[o + 2]!) boxes[o + 2] = z;
        if (x > boxes[o + 3]!) boxes[o + 3] = x;
        if (y > boxes[o + 4]!) boxes[o + 4] = y;
        if (z > boxes[o + 5]!) boxes[o + 5] = z;
      }
      for (let c: number = count - 1; c >= 0; --c) {
        if (left[c] === -1) continue;
        const o: number = 6 * c;
        const a: number = 6 * left[c]!;
        const b: number = 6 * right[c]!;
        for (let k: number = 0; k < 3; ++k) {
          boxes[o + k] = Math.min(boxes[a + k]!, boxes[b + k]!);
          boxes[o + 3 + k] = Math.max(boxes[a + 3 + k]!, boxes[b + 3 + k]!);
        }
      }
      against.forEach((r: number): void => {
        certified[r] = 0;
        const p: number = 6 * r;
        nodes.push(0);
        while (nodes.length !== 0) {
          const c: number = nodes.pop()!;
          const o: number = 6 * c;
          if (
            boxes[o]! > posedBounds[p + 3]! || boxes[o + 3]! < posedBounds[p]! ||
            boxes[o + 1]! > posedBounds[p + 4]! || boxes[o + 4]! < posedBounds[p + 1]! ||
            boxes[o + 2]! > posedBounds[p + 5]! || boxes[o + 5]! < posedBounds[p + 2]!
          )
            continue;
          if (left[c] === -1) {
            fields[c]!.push(r);
          } else nodes.push(right[c]!, left[c]!);
        }
      });
    }

    /**
     * Drop the neighbourhoods of the region in turn that lie the clearance away
     * from the skin of a partner across a seam, the widest ones first.
     *
     * Such a partner moves none of their vertices, and a vertex that no partner
     * moves needs no field either.
     */
    function dropClear(
      r: number,
      surface: IRegionSurfaceQuery,
      { left, right }: IRegionClusters,
      positions: ArrayLike<number>,
    ): void {
      certified[r] = 1;
      nodes.push(0);
      while (nodes.length !== 0) {
        const c: number = nodes.pop()!;
        const o: number = 6 * c;
        if (left[c] === -1 && !pending(c).has(r)) continue;
        const x = midpoint(boxes[o]!, boxes[o + 3]!);
        const y = midpoint(boxes[o + 1]!, boxes[o + 4]!);
        const z = midpoint(boxes[o + 2]!, boxes[o + 5]!);
        const radius = hypotBinary64(
          Math.max(x - boxes[o]!, boxes[o + 3]! - x),
          Math.max(y - boxes[o + 1]!, boxes[o + 4]! - y),
          Math.max(z - boxes[o + 2]!, boxes[o + 5]! - z),
        );
        if (!surface.clears(
          x, y, z,
          radius * (1 + 8 * Number.EPSILON) + 4 * Number.MIN_VALUE,
          positions,
          clearance,
        )) {
          if (left[c] !== -1) nodes.push(right[c]!, left[c]!);
          continue;
        }
        // In preorder a node's leaves are the nodes up to its last right half.
        let last: number = c;
        while (left[last] !== -1) last = right[last]!;
        for (let leaf: number = c; leaf <= last; ++leaf) {
          if (left[leaf] === -1) pending(leaf).delete(r);
        }
      }

      function pending(leaf: number): Set<number> {
        remaining[leaf] ??= new Set(fields[leaf]!);
        return remaining[leaf];
      }
    }

    const place = (posedBones: readonly IAutoMovieResolvedBone[]): boolean => {
      for (const r of needed) active[r]!.length = 0;
      needed.length = 0;
      for (let r: number = 0; r < regionCount; ++r) {
        if (partners[r]!.length === 0) continue;
        placement.place(r, posedBones);
      }

      for (const [a, b] of pairs) {
        if (measureRegionOverlap(posedBounds, a, b) < 0) continue;
        if (active[a]!.length === 0) needed.push(a);
        if (active[b]!.length === 0) needed.push(b);
        active[a]!.push(b);
        active[b]!.push(a);
      }
      return needed.length !== 0;
    };

    function forEachShift(
      positions: ArrayLike<number>,
      visit: Parameters<IImplicitProjector["forEachShift"]>[1],
    ): void {
      short = 0;
      const labels = input.vertexRegions;
      moves.length = 3;
      triangles.length = 0;
      budgets.length = 0;
      pushed.length = 0;
      for (const r of needed) {
        candidates[r]!.length = 0;
        bounded[r] = 0;
        skinBounded[r] = 0;
        refitted[r] = 0;
      }
      for (const a of needed)
        for (const b of active[a]!) {
          if (
            b < a ||
            separatesWorld(a, b, positions) ||
            separates(a, b, positions) ||
            separates(b, a, positions)
          )
            continue;
          candidates[a]!.push(b);
          candidates[b]!.push(a);
        }
      for (const self of needed) {
        if (candidates[self]!.length === 0 || lists[self]!.length === 0) continue;
        // Pass 1: evaluate geometric signed distance and rest-relative PBD
        // depth on vertices passing the implicit crease pre-check, keeping
        // candidate entries in strictly increasing vertex order.
        const activeEntries: {
          v: number;
          x0: number;
          y0: number;
          z0: number;
          invaders: number[];
          initialRegion: number;
          initialExcess: number;
          gx: number;
          gy: number;
          gz: number;
          cap: number;
          budget: number;
        }[] = [];
        // By disconnected partner: how deep each vertex lies in it, null until
        // the second pass measures one that lies outside.
        const depthByPartner: Map<number, Map<number, number | null>> = new Map();
        const entered: Set<number> = new Set();

        const partnersByRegion: (Float64Array | null | undefined)[] =
          seams[self]!;
        const list: Int32Array = lists[self]!;
        clusters[self] ??= clusterRegionMembers(input.restPositions, list, CLUSTER_LIMIT);
        const tree: IRegionClusters = clusters[self];
        meetFields(self, tree, positions);
        const { leafOf } = tree;
        const singleLeaf = tree.left.length === 1;
        for (let place: number = 0; place < list.length; ++place) {
          const leaf: number = leafOf[place]!;
          const against = singleLeaf ? candidates[self]! : fields[leaf]!;
          if (against.length === 0 || remaining[leaf]?.size === 0) continue;
          const v: number = list[place]!;
          const x0: number = positions[3 * v]!;
          const y0: number = positions[3 * v + 1]!;
          const z0: number = positions[3 * v + 2]!;
          let count: number = 0;
          for (let i: number = 0; i < against.length; ++i)
            if (contains(posedBounds, 6 * against[i]!, x0, y0, z0))
              by[count++] = against[i]!;
          if (count === 0) continue;
          // Fast implicit pre-check before touching posed surface BVHs.
          const d0: number = excess(self, by, count, x0, y0, z0, slopeOf);
          const norm0 = hypotBinary64(slopeOf[0]!, slopeOf[1]!, slopeOf[2]!);
          if (norm0 <= 0) continue;
          if (d0 <= -clearance * norm0 || d0 <= restExcessOf(self, v)) continue;

          // For one partner the maximum is its field and "other" still
          // holds its posed gradient. A surface query may use scratch storage.
          const single: number = count === 1 ? by[0]! : -1;
          const fx: number = other[0]!;
          const fy: number = other[1]!;
          const fz: number = other[2]!;
          invaders.length = 0;
          let cap: number = Infinity;
          let budget: number = 0;
          let hasRim: boolean = false;
          for (let i: number = 0; i < count; ++i) {
            const r: number = by[i]!;
            if (remaining[leaf]?.has(r) === false) continue;
            const surface: IRegionSurfaceQuery | null = surfaceOf(r);
            if (surface === null) {
              invaders.push(r);
              cap = Math.min(cap, regions[r]!.radius / 4);
              budget = Infinity;
              continue;
            }
            let seam: Float64Array | null | undefined = partnersByRegion[r];
            if (seam === undefined) {
              seam = seamOf(self, r);
              partnersByRegion[r] = seam;
            }
            // A seam never contributes to the disconnected rim pass.
            // Its positive motion requires both the field-depth and the
            // geodesic budgets to be positive, regardless of winding.
            const seamBudget: number = seam === null ? Infinity : seam[place]!;
            if (seamBudget <= 0) continue;
            // Seam-connected regions share joint skinning blends, so a flexed
            // vertex can drift off its rigid carrier field `f_self`; open
            // joint-cut regions (`surface.open`) also need the partner's
            // implicit interior (`f_r >= 0.5`) to reject empty space behind
            // non-planar cut-rim closures. Closed disconnected regions ride
            // independent carriers where Vaillant's crease `f_r = f_self` is
            // already bounded on real skin. The field depth takes one grid
            // read, so it decides before the surface is queried.
            let fieldDepth: number = Infinity;
            if (seam !== null || surface.open) {
              const distance: number = r === single
                ? fieldDistance(slopeOf[3]!, fx, fy, fz)
                : fieldDistance(
                    fieldAt(r, x0, y0, z0, other),
                    other[0]!,
                    other[1]!,
                    other[2]!,
                  );
              fieldDepth = distance < clearance
                ? Math.min(clearance, restFieldOf(v, r)) - distance
                : 0;
            }
            const rim: boolean = seam === null &&
              input.indices !== undefined && input.indices !== null;
            if (fieldDepth <= 0 && !rim) continue;
            let signed: number = Infinity;
            if (fieldDepth > 0) {
              if (!refitted[r]) {
                surface.refit(positions);
                refitted[r] = 1;
              }
              // A rim still needs its vertices, however far the partner is.
              if (!rim && certified[r] === 0) {
                dropClear(r, surface, tree, positions);
                if (remaining[leaf]?.has(r) === false) continue;
              }
              callbackRegion = r;
              signed = surface.signedDistance(
                x0,
                y0,
                z0,
                positions,
                posedFieldAt,
                clearance,
              );
            }
            if (signed >= clearance) {
              if (rim) {
                depthsIn(depthByPartner, r).set(v, null);
                hasRim = true;
              }
              continue;
            }
            const pbdDepth: number =
              Math.min(clearance, restDistanceOf(v, r)) - signed;
            if (rim)
              depthsIn(depthByPartner, r).set(v, Math.min(pbdDepth, fieldDepth));
            if (pbdDepth <= 0) {
              if (rim) hasRim = true;
              continue;
            }
            const localBudget: number = seam !== null || surface.open
              ? Math.min(pbdDepth, fieldDepth, seamBudget)
              : Infinity;
            if (rim) entered.add(r);
            invaders.push(r);
            cap = Math.min(cap, regions[r]!.radius / 4);
            if (localBudget > budget) budget = localBudget;
          }
          if (invaders.length > 0 || hasRim) {
            entryIndexOf[v] = activeEntries.length;
            activeEntries.push({
              v,
              x0,
              y0,
              z0,
              invaders: invaders.slice(),
              initialRegion: single,
              initialExcess: d0,
              gx: slopeOf[0]!,
              gy: slopeOf[1]!,
              gz: slopeOf[2]!,
              cap,
              budget,
            });
          }
        }

        // Pass 2 (coarse-mesh edge-corner resolution): when a triangle of
        // `self` has one vertex inside partner `r` and another beside it lies
        // less deep or outside, the edge between them can still slice a corner
        // of `r`. Give that one the depth of the deepest corner, less what it
        // lies outside. One rule on both sides of the partner's skin keeps the
        // budget even while a vertex crosses it.
        let selfTris: Int32Array | null | undefined;
        if (entered.size > 0) {
          selfTris = index.regionTrisOf(self);
          if (selfTris !== null) {
            for (const r of entered) {
              const depths: Map<number, number | null> = depthByPartner.get(r)!;
              // These maps admit only disconnected partners.
              const rCap: number = regions[r]!.radius / 4;
              for (let t: number = 0; t < selfTris.length; t += 3) {
                // An unmeasured or unlisted corner counts as none.
                const peak: number = Math.max(
                  depths.get(selfTris[t]!) || 0,
                  depths.get(selfTris[t + 1]!) || 0,
                  depths.get(selfTris[t + 2]!) || 0,
                );
                if (peak <= 0) continue;
                for (let k: number = 0; k < 3; ++k) {
                  const w: number = selfTris[t + k]!;
                  let depth: number | null | undefined = depths.get(w);
                  if (depth === undefined) continue;
                  const entry = activeEntries[entryIndexOf[w]!]!;
                  if (depth === null) {
                    depth =
                      depthOf(w, r, entry.x0, entry.y0, entry.z0, positions);
                    depths.set(w, depth);
                  }
                  const edgeBudget: number = peak + Math.min(0, depth);
                  if (edgeBudget <= 0) continue;
                  if (!entry.invaders.includes(r)) entry.invaders.push(r);
                  if (rCap < entry.cap) entry.cap = rCap;
                  if (edgeBudget > entry.budget) entry.budget = edgeBudget;
                }
              }
            }
          }
        }

        // Pass 3: Newton march on every active vertex bounded by `budget`.
        // Offset zero is for corners that stay at their skinned position.
        const start: number = moves.length;
        for (const entry of activeEntries) {
          if (entry.invaders.length === 0 || entry.budget <= 0) continue;
          const v: number = entry.v;
          const rest: number = restExcessOf(self, v);
          const x0: number = entry.x0;
          const y0: number = entry.y0;
          const z0: number = entry.z0;
          const cap: number = entry.cap;
          let x: number = x0;
          let y: number = y0;
          let z: number = z0;
          let remaining: number = entry.budget;
          // Without a depth no length bounds the way, which may curve. Each step
          // must then take off the excess, or half of it is tried instead.
          const bounded: boolean = remaining < Infinity;
          let fromX: number = x0;
          let fromY: number = y0;
          let fromZ: number = z0;
          let wayX: number = 0;
          let wayY: number = 0;
          let wayZ: number = 0;
          let tried: number = 0;
          let fall: number = 0;
          let highest: number = Infinity;
          for (
            let step: number = 0;
            remaining > CONVERGED;
            ++step
          ) {
            // The rim pass can add partners. Reuse only an unchanged
            // single-partner crease at the original point.
            const initial: boolean =
              step === 0 && entry.invaders.length === 1 &&
              entry.invaders[0] === entry.initialRegion;
            const d: number = initial
              ? entry.initialExcess
              : excess(
                  self,
                  entry.invaders,
                  entry.invaders.length,
                  x,
                  y,
                  z,
                  slopeOf,
                );
            if (
              !bounded && step > 0 &&
              (d >= highest || d > highest - FALL * tried * fall)
            ) {
              tried /= 2;
              x = fromX;
              y = fromY;
              z = fromZ;
              if (tried < CONVERGED) {
                short = Math.max(short, depthIn(entry.invaders, v, x, y, z, positions));
                break;
              }
              x -= tried * wayX;
              y -= tried * wayY;
              z -= tried * wayZ;
              continue;
            }
            const gx: number = initial ? entry.gx : slopeOf[0]!;
            const gy: number = initial ? entry.gy : slopeOf[1]!;
            const gz: number = initial ? entry.gz : slopeOf[2]!;
            const norm = hypotBinary64(gx, gy, gz);
            if (norm <= 0) {
              // Where both fields are level no way leads on. At most the budget is left of it.
              short = Math.max(
                short,
                bounded ? remaining : depthIn(entry.invaders, v, x, y, z, positions),
              );
              break;
            }
            // Newton's step on d down to the larger of its rest value and
            // `clearance` short of the crease, bounded by per-step cap and
            // remaining geometric penetration budget.
            const target: number = d - Math.max(rest, -clearance * norm);
            if (target <= 0) break;
            let length: number = target / norm;
            if (length > cap) length = cap;
            if (length > remaining) length = remaining;
            if (!bounded) {
              fromX = x;
              fromY = y;
              fromZ = z;
              wayX = gx / norm;
              wayY = gy / norm;
              wayZ = gz / norm;
              tried = length;
              fall = norm;
              highest = d;
            }
            x -= length * (gx / norm);
            y -= length * (gy / norm);
            z -= length * (gz / norm);
            if (length < CONVERGED) break;
            if (!bounded) continue;
            // A step that rounds away against the way left would never end it.
            const next: number = remaining - length;
            if (next === remaining) break;
            remaining = next;
          }
          if (x === x0 && y === y0 && z === z0) continue;
          if (input.indices === undefined || input.indices === null) {
            visit(
              v,
              x - x0,
              y - y0,
              z - z0,
              self,
              entry.budget,
              candidates[self]!,
            );
            continue;
          }
          placed[v] = moves.length;
          moves.push(x - x0, y - y0, z - z0);
        }
        if (moves.length === start) {
          for (let i: number = 0; i < activeEntries.length; ++i)
            entryIndexOf[activeEntries[i]!.v] = -1;
          continue;
        }
        if (selfTris === undefined) selfTris = index.regionTrisOf(self);
        const smoother: ContactSmoother | null = smootherOf(self, selfTris);
        if (smoother !== null) {
          activeVerts.length = 0;
          for (let i: number = 0; i < activeEntries.length; ++i) {
            const v: number = activeEntries[i]!.v;
            if (placed[v] !== 0) activeVerts.push(v);
          }
          const againstAll: readonly number[] = candidates[self]!;
          const seamMaps: Map<number, number>[] = [];
          for (let i: number = 0; i < againstAll.length; ++i) {
            const distances: Map<number, number> | null =
              index.geodesicToPartner(self, againstAll[i]!);
            if (distances !== null) seamMaps.push(distances);
          }
          const seamLimitOf = (v: number): number => {
            let cap: number = Infinity;
            for (let i: number = 0; i < seamMaps.length; ++i) {
              const d: number | undefined = seamMaps[i]!.get(v);
              if (d !== undefined && 0.5 * d < cap) cap = 0.5 * d;
            }
            return cap;
          };
          const excessAt = (
            v: number,
            x: number,
            y: number,
            z: number,
          ): number => {
            const d: number = excess(
              self,
              againstAll,
              againstAll.length,
              x,
              y,
              z,
              slopeOf,
            );
            if (slopeOf[3]! <= 0) return -Infinity;
            const norm: number = hypotBinary64(
              slopeOf[0]!,
              slopeOf[1]!,
              slopeOf[2]!,
            );
            return d - Math.max(restExcessOf(self, v), -clearance * norm);
          };
          smoother(
            positions,
            placed,
            moves,
            activeVerts,
            seamLimitOf,
            excessAt,
            emittedVerts,
          );
        } else {
          emittedVerts.length = 0;
          for (let i: number = 0; i < activeEntries.length; ++i) {
            const v: number = activeEntries[i]!.v;
            if (placed[v] !== 0) emittedVerts.push(v);
          }
        }
        if (selfTris !== null) collect(selfTris, false);
        for (const v of emittedVerts) {
          if (placed[v] === 0) continue;
          pushed.push(v);
          const entryIdx: number = entryIndexOf[v]!;
          budgets.push(entryIdx >= 0 ? activeEntries[entryIdx]!.budget : Infinity);
        }
        for (let i: number = 0; i < activeEntries.length; ++i)
          entryIndexOf[activeEntries[i]!.v] = -1;
      }
      if (!pushed.length) return;
      // Both sides of a join must have their final smoothed pushes before the area test.
      // A sparse skin supplies no positions outside the regions requested by place().
      collect(index.seamTriangles?.() ?? input.indices!, true);
      if (triangles.length) {
        const asked: readonly number[] = moves.slice();
        holdImplicitOrientation(input.restPositions, positions, triangles, placed, moves, pushed);
        for (const v of pushed) {
          const o: number = placed[v]!;
          short = Math.max(short, hypotBinary64(
            asked[o]! - moves[o]!,
            asked[o + 1]! - moves[o + 1]!,
            asked[o + 2]! - moves[o + 2]!,
          ));
        }
      }
      for (const [i, v] of pushed.entries()) {
        const o: number = placed[v]!;
        placed[v] = 0;
        const dx: number = moves[o]!;
        const dy: number = moves[o + 1]!;
        const dz: number = moves[o + 2]!;
        if (dx === 0 && dy === 0 && dz === 0) continue;
        const self: number = labels[v]!;
        visit(v, dx, dy, dz, self, budgets[i]!, candidates[self]!);
      }

      function collect(source: ArrayLike<number>, seam: boolean): void {
        for (let t: number = 0; t < source.length; t += 3) {
          const a: number = source[t]!;
          const b: number = source[t + 1]!;
          const c: number = source[t + 2]!;
          if ((placed[a]! | placed[b]! | placed[c]!) === 0) continue;
          if (seam) {
            const x: number = labels[a]!;
            const y: number = labels[b]!;
            const z: number = labels[c]!;
            if ((x === y && y === z) || !active[x]?.length || !active[y]?.length || !active[z]?.length) continue;
          }
          triangles.push(a, b, c);
        }
      }
    }

    /** How deep a vertex lies in a disconnected partner, negative outside it. */
    function depthOf(
      v: number,
      r: number,
      x: number,
      y: number,
      z: number,
      positions: ArrayLike<number>,
    ): number {
      const surface: IRegionSurfaceQuery = surfaceOf(r)!;
      const rest: number = Math.min(clearance, restDistanceOf(v, r));
      callbackRegion = r;
      const depth: number =
        rest - surface.signedDistance(x, y, z, positions, posedFieldAt);
      if (!surface.open) return depth;
      const distance: number = fieldDistance(
        fieldAt(r, x, y, z, other),
        other[0]!,
        other[1]!,
        other[2]!,
      );
      return Math.min(depth, Math.min(clearance, restFieldOf(v, r)) - distance);
    }

    /** How deep a vertex that found no way out still lies in the regions that pushed it. */
    function depthIn(
      invaders: readonly number[],
      v: number,
      x: number,
      y: number,
      z: number,
      positions: ArrayLike<number>,
    ): number {
      let depth: number = 0;
      for (const r of invaders)
        depth = Math.max(
          depth,
          surfaceOf(r) !== null
            ? depthOf(v, r, x, y, z, positions)
            : Math.min(clearance, restFieldOf(v, r)) - fieldDistance(
                fieldAt(r, x, y, z, other),
                other[0]!,
                other[1]!,
                other[2]!,
              ),
        );
      return depth;
    }

    function project(
      positions: ArrayLike<number>,
    ): AutoMovieGeometryImplicitSkinning.IProjection {
      const moved: number[] = [];
      const displacement: number[] = [];
      forEachShift(
        positions,
        (v: number, dx: number, dy: number, dz: number): void => {
          moved.push(v);
          displacement.push(dx, dy, dz);
        },
      );
      // The sampled fields place the crease no nearer than their deviation.
      return packImplicitProjection(moved, displacement, short > deviation ? short : 0);
    }
    return { place, needed, forEachShift, project };
  }

  function fieldDistance(
    value: number,
    gx: number,
    gy: number,
    gz: number,
  ): number {
    const length: number = hypotBinary64(gx, gy, gz);
    return length > 0
      ? (0.5 - value) / length
      : value >= 0.5
        ? -Infinity
        : Infinity;
  }

  function depthsIn(
    byPartner: Map<number, Map<number, number | null>>,
    r: number,
  ): Map<number, number | null> {
    let depths: Map<number, number | null> | undefined = byPartner.get(r);
    if (depths === undefined) {
      depths = new Map();
      byPartner.set(r, depths);
    }
    return depths;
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
}
