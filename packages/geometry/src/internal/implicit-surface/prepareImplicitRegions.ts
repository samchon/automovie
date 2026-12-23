import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { AutoMovieGeometryImplicitSkinning } from "../../skinning/AutoMovieGeometryImplicitSkinning";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import type { IImplicitProjector } from "./IImplicitProjector";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IPreparedImplicitContact } from "./IPreparedImplicitContact";
import type { IImplicitSheet } from "./IImplicitSheet";
import type { IRegionClusters } from "./IRegionClusters";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { clusterRegionMembers } from "./clusterRegionMembers";
import { collectImplicitMembers } from "./collectImplicitMembers";
import { implicitOrientationStep } from "./implicitOrientationStep";
import { packImplicitProjection } from "./packImplicitProjection";
import { slideImplicitSkin } from "./slideImplicitSkin";
import { prepareImplicitRegionIndex } from "./prepareImplicitRegionIndex";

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
 * reversal even if deep penetration remains. This covers triangles wholly
 * inside one region. The result depends on the pose alone.
 *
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
  /** Newton's cap bounds a stall. A sub-micrometre step ends the march. */
  const ITERATIONS: number = 24;
  const CONVERGED: number = 1e-6;
  const { regions, carriers, restBones, pairs, clearance } = input;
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
  // its vertices from a partner at once.
  const clusters: (IRegionClusters | undefined)[] = [];
  const CLUSTER_LIMIT: number = 32;

  // Each directed seam depends on rest topology and shape, never on pose.
  // Keep null for disconnected regions and leave untouched pairs unprepared.
  const seams: (Map<number, number> | null | undefined)[][] =
    regions.map((): (Map<number, number> | null | undefined)[] => []);
  const restExcess: Float64Array = new Float64Array(input.vertexRegions.length);
  // The compact field has no support beyond its region's box. Use the same
  // gate at rest and in the pose, including when the region is far away.
  lists.forEach((list: Int32Array, self: number): void => {
    for (const v of list) {
      const x: number = input.restPositions[3 * v]!;
      const y: number = input.restPositions[3 * v + 1]!;
      const z: number = input.restPositions[3 * v + 2]!;
      let peak: number = 0;
      for (const r of partners[self]!)
        peak = Math.max(peak, index.gridOf(r)(x, y, z));
      restExcess[v] = peak - index.gridOf(self)(x, y, z);
    }
  });
  return { members: lists, instantiate };

  function instantiate(): IImplicitProjector {
    const active: number[][] = regions.map((): number[] => []);
    const needed: number[] = [];
    const by: number[] = [];
    const invaders: number[] = [];
    const moves: number[] = [0, 0, 0];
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
    // Precomputed row-major 3x3 carrier rotation matrices (identity until first
    // pose) and per-region cached rest grid samplers.
    const rotMat: Float64Array = new Float64Array(9 * regionCount);
    for (let r: number = 0; r < regionCount; ++r) {
      const m: number = 9 * r;
      rotMat[m] = 1;
      rotMat[m + 4] = 1;
      rotMat[m + 8] = 1;
    }
    const gridCache: (ReturnType<IImplicitRegionIndex["gridOf"]> | null)[] =
      new Array<ReturnType<IImplicitRegionIndex["gridOf"]> | null>(
        regionCount,
      ).fill(null);
    function gridOfRegion(
      r: number,
    ): ReturnType<IImplicitRegionIndex["gridOf"]> {
      let g: ReturnType<IImplicitRegionIndex["gridOf"]> | null = gridCache[r]!;
      if (g === null) {
        g = index.gridOf(r);
        gridCache[r] = g;
      }
      return g;
    }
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
      const value: number = gridOfRegion(r)(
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
    ): number => gridOfRegion(callbackRegion)(qx, qy, qz, out);

    // Pose-invariant rest queries of `(v, r)`, each filled when a pose first
    // needs it: the partner field's distance at rest, which costs one grid
    // read, and the signed distance to the partner's watertight surface.
    const restFields: Map<number, number> = new Map();
    const restDistances: Map<number, number> = new Map();
    function restFieldOf(v: number, r: number): number {
      const key: number = v * regionCount + r;
      let distance: number | undefined = restFields.get(key);
      if (distance === undefined) {
        const value: number = gridOfRegion(r)(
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
      for (let i: number = 0; i < by.length; ++i) {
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

    const bounded: Uint8Array = new Uint8Array(regionCount);
    const candidates: number[][] = regions.map((): number[] => []);
    const gap: number = 2 * clearance;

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
        if (lx < minX) minX = lx;
        if (lx > maxX) maxX = lx;
        if (ly < minY) minY = ly;
        if (ly > maxY) maxY = ly;
        if (lz < minZ) minZ = lz;
        if (lz > maxZ) maxZ = lz;
      }
      const start: number = 6 * r;
      slabs[start] = minX - gap;
      slabs[start + 1] = minY - gap;
      slabs[start + 2] = minZ - gap;
      slabs[start + 3] = maxX + gap;
      slabs[start + 4] = maxY + gap;
      slabs[start + 5] = maxZ + gap;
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
        if (lx >= s0) outside &= ~1;
        if (lx <= s3) outside &= ~8;
        if (ly >= s1) outside &= ~2;
        if (ly <= s4) outside &= ~16;
        if (lz >= s2) outside &= ~4;
        if (lz <= s5) outside &= ~32;
        if (outside === 0) return false;
      }
      return true;
    }

    // Per posed neighbourhood of the region in turn: its box, whether each
    // partner may move it, and how many partners may.
    let boxes: Float64Array = new Float64Array(0);
    let meets: Uint8Array = new Uint8Array(0);
    let meeting: Uint8Array = new Uint8Array(0);
    const meetRow: Int32Array = new Int32Array(regionCount);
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
      if (meeting.length < count) {
        boxes = new Float64Array(6 * count);
        meeting = new Uint8Array(count);
      }
      if (meets.length < count * against.length)
        meets = new Uint8Array(count * against.length);
      // One leaf holds too few vertices to repay a box or a certificate.
      if (count === 1) {
        meeting[0] = against.length;
        against.forEach((r: number, row: number): void => {
          meetRow[r] = row;
          meets[row] = 1;
          certified[r] = 1;
        });
        return;
      }
      meeting.fill(0);
      meets.fill(0);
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
      against.forEach((r: number, row: number): void => {
        meetRow[r] = count * row;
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
            meets[count * row + c] = 1;
            meeting[c] = meeting[c]! + 1;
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
      const row: number = meetRow[r]!;
      nodes.push(0);
      while (nodes.length !== 0) {
        const c: number = nodes.pop()!;
        const o: number = 6 * c;
        const x: number = boxes[o + 3]! - boxes[o]!;
        const y: number = boxes[o + 4]! - boxes[o + 1]!;
        const z: number = boxes[o + 5]! - boxes[o + 2]!;
        if (left[c] === -1 && meets[row + c] === 0) continue;
        if (!surface.clears(
          boxes[o]! + 0.5 * x,
          boxes[o + 1]! + 0.5 * y,
          boxes[o + 2]! + 0.5 * z,
          0.5 * Math.sqrt(x * x + y * y + z * z),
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
          if (meets[row + leaf] === 0) continue;
          meets[row + leaf] = 0;
          meeting[leaf] = meeting[leaf]! - 1;
        }
      }
    }

    const overlap = (a: number, b: number): boolean => {
      const ao: number = 6 * a;
      const bo: number = 6 * b;
      return !(
        posedBounds[ao + 3]! < posedBounds[bo]! ||
        posedBounds[bo + 3]! < posedBounds[ao]! ||
        posedBounds[ao + 4]! < posedBounds[bo + 1]! ||
        posedBounds[bo + 4]! < posedBounds[ao + 1]! ||
        posedBounds[ao + 5]! < posedBounds[bo + 2]! ||
        posedBounds[bo + 5]! < posedBounds[ao + 2]!
      );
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
          inverse(rest.worldRotation),
        );
        const qx: number = q.x;
        const qy: number = q.y;
        const qz: number = q.z;
        const qw: number = q.w;
        const xx: number = qx * qx;
        const yy: number = qy * qy;
        const zz: number = qz * qz;
        const xy: number = qx * qy;
        const xz: number = qx * qz;
        const yz: number = qy * qz;
        const wx: number = qw * qx;
        const wy: number = qw * qy;
        const wz: number = qw * qz;
        const m0: number = 1 - 2 * (yy + zz);
        const m1: number = 2 * (xy - wz);
        const m2: number = 2 * (xz + wy);
        const m3: number = 2 * (xy + wz);
        const m4: number = 1 - 2 * (xx + zz);
        const m5: number = 2 * (yz - wx);
        const m6: number = 2 * (xz - wy);
        const m7: number = 2 * (yz + wx);
        const m8: number = 1 - 2 * (xx + yy);
        const m: number = 9 * r;
        rotMat[m] = m0;
        rotMat[m + 1] = m1;
        rotMat[m + 2] = m2;
        rotMat[m + 3] = m3;
        rotMat[m + 4] = m4;
        rotMat[m + 5] = m5;
        rotMat[m + 6] = m6;
        rotMat[m + 7] = m7;
        rotMat[m + 8] = m8;
        const rx: number = rest.worldPosition.x;
        const ry: number = rest.worldPosition.y;
        const rz: number = rest.worldPosition.z;
        const sx: number = posed.worldPosition.x - (m0 * rx + m1 * ry + m2 * rz);
        const sy: number = posed.worldPosition.y - (m3 * rx + m4 * ry + m5 * rz);
        const sz: number = posed.worldPosition.z - (m6 * rx + m7 * ry + m8 * rz);
        shifts[3 * r] = sx;
        shifts[3 * r + 1] = sy;
        shifts[3 * r + 2] = sz;
        const box: ArrayLike<number> = regions[r]!.bounds;
        // Arvo (1990) exact rotated AABB bounds directly from the 3x3 matrix.
        const bx0: number = box[0]!;
        const by0: number = box[1]!;
        const bz0: number = box[2]!;
        const bx1: number = box[3]!;
        const by1: number = box[4]!;
        const bz1: number = box[5]!;
        const pOff: number = 6 * r;
        const a00: number = m0 * bx0;
        const b00: number = m0 * bx1;
        const a01: number = m1 * by0;
        const b01: number = m1 * by1;
        const a02: number = m2 * bz0;
        const b02: number = m2 * bz1;
        posedBounds[pOff] =
          sx +
          (a00 < b00 ? a00 : b00) +
          (a01 < b01 ? a01 : b01) +
          (a02 < b02 ? a02 : b02);
        posedBounds[pOff + 3] =
          sx +
          (a00 > b00 ? a00 : b00) +
          (a01 > b01 ? a01 : b01) +
          (a02 > b02 ? a02 : b02);
        const a10: number = m3 * bx0;
        const b10: number = m3 * bx1;
        const a11: number = m4 * by0;
        const b11: number = m4 * by1;
        const a12: number = m5 * bz0;
        const b12: number = m5 * bz1;
        posedBounds[pOff + 1] =
          sy +
          (a10 < b10 ? a10 : b10) +
          (a11 < b11 ? a11 : b11) +
          (a12 < b12 ? a12 : b12);
        posedBounds[pOff + 4] =
          sy +
          (a10 > b10 ? a10 : b10) +
          (a11 > b11 ? a11 : b11) +
          (a12 > b12 ? a12 : b12);
        const a20: number = m6 * bx0;
        const b20: number = m6 * bx1;
        const a21: number = m7 * by0;
        const b21: number = m7 * by1;
        const a22: number = m8 * bz0;
        const b22: number = m8 * bz1;
        posedBounds[pOff + 2] =
          sz +
          (a20 < b20 ? a20 : b20) +
          (a21 < b21 ? a21 : b21) +
          (a22 < b22 ? a22 : b22);
        posedBounds[pOff + 5] =
          sz +
          (a20 > b20 ? a20 : b20) +
          (a21 > b21 ? a21 : b21) +
          (a22 > b22 ? a22 : b22);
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

    /**
     * Visit each nonzero shift of the regions in turn, metres.
     *
     * @param skinned The skinned surface, metres.
     * @param positions The surface as the rounds before left it.
     * @param selves The regions to push, or null for every overlapping one.
     * @param spent How far the rounds before moved a vertex.
     * @returns The regions whose pushes were held back.
     */
    function pushRegions(
      skinned: ArrayLike<number>,
      positions: ArrayLike<number>,
      selves: readonly number[] | null,
      spent: (vertex: number) => number,
      visit: (vertex: number, dx: number, dy: number, dz: number) => void,
    ): number[] {
      const held: number[] = [];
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
      for (const self of selves ?? needed) {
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
          initialRegion: number;
          initialExcess: number;
          gx: number;
          gy: number;
          gz: number;
          cap: number;
          budget: number;
        }[] = [];
        const entryByVert: Map<number, number> = new Map();
        const directDepthByPartner: Map<number, Map<number, number>> = new Map();
        const rimExtByPartner: Map<number, Map<number, number>> = new Map();

        const partnersByRegion: (Map<number, number> | null | undefined)[] =
          seams[self]!;
        const list: Int32Array = lists[self]!;
        const tree: IRegionClusters =
          clusters[self] ??= clusterRegionMembers(input.restPositions, list, CLUSTER_LIMIT);
        meetFields(self, tree, positions);
        for (let place: number = 0; place < list.length; ++place) {
          const leaf: number = tree.leafOf[place]!;
          if (meeting[leaf] === 0) continue;
          const v: number = list[place]!;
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
          if (norm20 <= 0) continue;
          const norm0: number = Math.sqrt(norm20);
          if (d0 - Math.max(rest, -clearance * norm0) <= 0) continue;

          // For one partner the maximum is its field and "other" still
          // holds its posed gradient. A surface query may use scratch storage.
          const single: number = by.length === 1 ? by[0]! : -1;
          const fx: number = other[0]!;
          const fy: number = other[1]!;
          const fz: number = other[2]!;
          invaders.length = 0;
          let cap: number = Infinity;
          let budget: number = 0;
          let hasRim: boolean = false;
          for (const r of by) {
            if (meets[meetRow[r]! + leaf] === 0) continue;
            const surface: IRegionSurfaceQuery | null = surfaceOf(r);
            if (surface === null) {
              invaders.push(r);
              cap = Math.min(cap, regions[r]!.radius / 4);
              budget = Infinity;
              continue;
            }
            let geoMap: Map<number, number> | null | undefined =
              partnersByRegion[r];
            if (geoMap === undefined) {
              geoMap = index.geodesicToPartner(self, r);
              partnersByRegion[r] = geoMap;
            }
            // A seam never contributes to the disconnected rim pass.
            // Its positive motion requires both the field-depth and the
            // geodesic budgets to be positive, regardless of winding.
            const seamBudget: number =
              geoMap === null
                ? Infinity
                : 0.5 * (geoMap.get(v) ?? Infinity) - spent(v);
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
            if (geoMap !== null || surface.open) {
              const distance: number = r === single
                ? fieldDistance(slopeOf[3]!, fx, fy, fz)
                : fieldDistance(
                    fieldAt(r, x0, y0, z0, other),
                    other[0]!, other[1]!, other[2]!,
                  );
              fieldDepth = distance < clearance
                ? Math.min(clearance, restFieldOf(v, r)) - distance
                : 0;
            }
            const rim: boolean = geoMap === null &&
              input.indices !== undefined && input.indices !== null;
            if (!(fieldDepth > 0) && !rim) continue;
            let signed: number = Infinity;
            if (fieldDepth > 0) {
              if (!refitted[r]) {
                surface.refit(positions);
                refitted[r] = 1;
              }
              // A rim still needs its vertices, however far the partner is.
              if (!rim && certified[r] === 0) {
                dropClear(r, surface, tree, positions);
                if (meets[meetRow[r]! + leaf] === 0) continue;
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
                let rimMap: Map<number, number> | undefined =
                  rimExtByPartner.get(r);
                if (rimMap === undefined) {
                  rimMap = new Map();
                  rimExtByPartner.set(r, rimMap);
                }
                // The second pass measures it, if a corner beside it is inside.
                rimMap.set(v, -1);
                hasRim = true;
              }
              continue;
            }
            const pbdDepth: number =
              Math.min(clearance, restDistanceOf(v, r)) - signed;
            if (pbdDepth <= 0) continue;
            const localBudget: number = geoMap !== null || surface.open
              ? Math.min(pbdDepth, fieldDepth, seamBudget)
              : Infinity;
            if (rim) {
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
        // `self` has one vertex `u` directly inside partner `r` (`pbdDepth(u)`)
        // and an adjacent vertex `w` just outside (`ext = signed(w) - clearance`)
        // that already passed `d0 > 0`, the edge chord can still slice a corner
        // of `r`. Propagate the C0-continuous residual depth `pbdDepth(u) - ext`
        // (vanishing smoothly at both `pbdDepth(u) -> 0` and `ext -> pbdDepth`).
        let selfTris: Int32Array | null | undefined;
        if (directDepthByPartner.size > 0 && rimExtByPartner.size > 0) {
          selfTris = index.regionTrisOf(self);
          if (selfTris !== null && selfTris.length > 0) {
            for (const [r, rimMap] of rimExtByPartner) {
              const dirMap: Map<number, number> | undefined =
                directDepthByPartner.get(r);
              if (dirMap === undefined || dirMap.size === 0) continue;
              // Both rim maps admit only disconnected partners.
              const rCap: number = regions[r]!.radius / 4;
              for (let t: number = 0; t < selfTris.length; t += 3) {
                const a: number = selfTris[t]!;
                const b: number = selfTris[t + 1]!;
                const c: number = selfTris[t + 2]!;
                const da: number = dirMap.get(a) ?? 0;
                const db: number = dirMap.get(b) ?? 0;
                const dc: number = dirMap.get(c) ?? 0;
                const peak: number = Math.max(da, db, dc);
                if (peak <= 0) continue;
                for (let k: number = 0; k < 3; ++k) {
                  const w: number = selfTris[t + k]!;
                  let ext: number | undefined = rimMap.get(w);
                  if (ext === undefined) continue;
                  const entry = activeEntries[entryByVert.get(w)!]!;
                  if (ext < 0) {
                    callbackRegion = r;
                    ext = surfaceOf(r)!.signedDistance(
                      entry.x0,
                      entry.y0,
                      entry.z0,
                      positions,
                      posedFieldAt,
                    ) - clearance;
                    // One that the partner's field left out is no rim.
                    if (ext < 0) ext = Infinity;
                    rimMap.set(w, ext);
                  }
                  const edgeBudget: number = peak - ext;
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
        // Reuse the rim lookup for sparse displacement offsets. Reserve
        // offset zero for corners that stay at their skinned position.
        moves.length = 3;
        const pushes: Map<number, readonly [number, number, number]> = new Map();
        entryByVert.clear();
        for (const entry of activeEntries) {
          if (entry.invaders.length === 0 || entry.budget <= 0) continue;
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
            // The rim pass can add partners. Reuse only an unchanged
            // single-partner crease at the original point.
            const initial: boolean =
              step === 0 && entry.invaders.length === 1 &&
              entry.invaders[0] === entry.initialRegion;
            const d: number = initial
              ? entry.initialExcess
              : excess(self, entry.invaders, x, y, z, slopeOf);
            const gx: number = initial ? entry.gx : slopeOf[0]!;
            const gy: number = initial ? entry.gy : slopeOf[1]!;
            const gz: number = initial ? entry.gz : slopeOf[2]!;
            const norm2: number = gx * gx + gy * gy + gz * gz;
            if (norm2 <= 0) break;
            // Newton's step on d down to the larger of its rest value and
            // `clearance` short of the crease, bounded by per-step cap and
            // remaining geometric penetration budget.
            const norm: number = Math.sqrt(norm2);
            const target: number = d - Math.max(rest, -clearance * norm);
            if (target <= 0) break;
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
          if (input.indices === undefined || input.indices === null) {
            visit(
              v,
              x - x0,
              y - y0,
              z - z0,
            );
            continue;
          }
          pushes.set(v, [x - x0, y - y0, z - z0]);
        }
        if (pushes.size === 0) continue;
        // Pass 4: the skin beside the pushed places slides along with them.
        const sheet: IImplicitSheet | null = index.sheetOf(self);
        if (sheet !== null)
          slideImplicitSkin(sheet, positions, pushes, regions[self]!.radius);
        for (const [v, push] of pushes) {
          entryByVert.set(v, moves.length);
          moves.push(...push);
        }
        if (selfTris === undefined) selfTris = index.regionTrisOf(self);
        if (
          selfTris !== null &&
          sheet !== null &&
          implicitOrientationStep(
            skinned,
            positions,
            selfTris,
            entryByVert,
            moves,
            sheet.copies,
          )
        )
          held.push(self);
        for (const v of [...pushes.keys()].sort((a, b): number => a - b)) {
          const offset: number = entryByVert.get(v)!;
          visit(v, moves[offset]!, moves[offset + 1]!, moves[offset + 2]!);
        }
      }
      return held;
    }

    /**
     * Push, slide and push again while a face holds a region back, as Vaillant
     * et al. (2013), section 4.3, march and relax in turn. The slide spreads
     * the faces that held the last push.
     */
    function project(
      positions: ArrayLike<number>,
    ): AutoMovieGeometryImplicitSkinning.IProjection {
      const total: Map<number, [number, number, number]> = new Map();
      let surface: ArrayLike<number> = positions;
      let selves: number[] | null = null;
      for (let round: number = 0; round < ROUNDS; ++round) {
        const steps: [vertex: number, step: [number, number, number]][] = [];
        selves = pushRegions(
          positions,
          surface,
          selves,
          (v: number): number => {
            const moved: [number, number, number] | undefined = total.get(v);
            return moved === undefined ? 0 : Math.hypot(...moved);
          },
          (v: number, dx: number, dy: number, dz: number): void => {
            steps.push([v, [dx, dy, dz]]);
          },
        );
        for (const [v, step] of steps) {
          const moved: [number, number, number] | undefined = total.get(v);
          if (moved === undefined) total.set(v, step);
          else for (let k: number = 0; k < 3; ++k) moved[k] = moved[k]! + step[k]!;
        }
        if (selves.length === 0 || round + 1 === ROUNDS) break;
        const next: Float64Array = Float64Array.from(positions);
        for (const [v, moved] of total)
          for (let k: number = 0; k < 3; ++k)
            next[3 * v + k] = next[3 * v + k]! + moved[k]!;
        surface = next;
      }
      const moved: number[] = [];
      const displacement: number[] = [];
      for (const [v, shift] of total) {
        moved.push(v);
        displacement.push(...shift);
      }
      return packImplicitProjection(moved, displacement);
    }
    return { place, needed, project };
  }

  function fieldDistance(
    value: number,
    gx: number,
    gy: number,
    gz: number,
  ): number {
    const length: number = Math.hypot(gx, gy, gz);
    return length > 1e-12
      ? (0.5 - value) / length
      : value >= 0.5
        ? -Infinity
        : Infinity;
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

/** Own: on crossed and fully bent limbs, four more rounds gain little. */
const ROUNDS: number = 4;
