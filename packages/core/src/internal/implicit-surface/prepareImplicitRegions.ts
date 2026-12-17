import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { AutoMovieCoreImplicitSkinning } from "../../skinning/AutoMovieCoreImplicitSkinning";
import type { IImplicitProjector } from "./IImplicitProjector";
import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import type { IPreparedImplicitContact } from "./IPreparedImplicitContact";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";
import { collectImplicitMembers } from "./collectImplicitMembers";
import { implicitOrientationStep } from "./implicitOrientationStep";
import { packImplicitProjection } from "./packImplicitProjection";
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
  input: AutoMovieCoreImplicitSkinning.IContactInput,
  shared?: IImplicitRegionIndex,
): IPreparedImplicitContact {
  /** Newton's cap bounds a stall. A sub-micrometre step ends the march. */
  const ITERATIONS: number = 24;
  const CONVERGED: number = 1e-6;
  const { regions, carriers, restBones, pairs, clearance } = input;
  if (!(clearance >= 0))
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
      const value: number = index.gridOf(r)(
        point[0]!,
        point[1]!,
        point[2]!,
        gradient,
      );
      rotate(q.x, q.y, q.z, q.w, gradient[0]!, gradient[1]!, gradient[2]!, out);
      return value;
    }
    const point: Float64Array = new Float64Array(3);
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
    ): number => index.gridOf(callbackRegion)(qx, qy, qz, out);

    // Pose-invariant rest queries of `(v, r)`: the rest signed distance to
    // the partner's watertight surface and the partner field's rest crease
    // depth. Both are pure functions of the rest coordinate, filled lazily
    // once the posed clearance gate passes and reused by every later pose.
    const restCache: Map<number, Float64Array> = new Map();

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
        const box: ArrayLike<number> = regions[r]!.bounds;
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

    function forEachShift(
      positions: ArrayLike<number>,
      visit: Parameters<IImplicitProjector["forEachShift"]>[1],
    ): void {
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

          // For one partner the maximum is its field and "other" still
          // holds its posed gradient. A surface query may use scratch storage.
          const single: number = by.length === 1 ? by[0]! : -1;
          const fx: number = other[0]!;
          const fy: number = other[1]!;
          const fz: number = other[2]!;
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
            let geoMap: Map<number, number> | null | undefined =
              partnersByRegion[r];
            if (geoMap === undefined) {
              geoMap = index.geodesicToPartner(self, r);
              partnersByRegion[r] = geoMap;
            }
            // A seam never contributes to the disconnected rim pass.
            // Its positive motion requires both the field-depth and the
            // geodesic budgets to be positive, regardless of winding.
            const cacheKey: number = v * regionCount + r;
            let cached: Float64Array | undefined;
            let seamDistance: number = Infinity;
            let seamBudget: number = Infinity;
            if (geoMap !== null) {
              seamBudget = 0.5 * (geoMap.get(v) ?? Infinity);
              if (!(seamBudget > 0)) continue;
              const peak: number = r === single
                ? slopeOf[3]!
                : fieldAt(r, x0, y0, z0, other);
              seamDistance = r === single
                ? fieldDistance(peak, fx, fy, fz)
                : fieldDistance(peak, other[0]!, other[1]!, other[2]!);
              if (!(seamDistance < clearance)) continue;
              cached = restCache.get(cacheKey);
              if (cached !== undefined && !(seamDistance <
                cached[1]!))
                continue;
            }
            if (!refitted[r]) {
              surface.refit(positions);
              refitted[r] = 1;
            }
            callbackRegion = r;
            const signed: number = surface.signedDistance(
              x0,
              y0,
              z0,
              positions,
              posedFieldAt,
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
            if (geoMap === null) cached = restCache.get(cacheKey);
            if (cached === undefined) {
              const restSurface: IRegionSurfaceQuery | null =
                index.restSurfaceOf(r);
              callbackRegion = r;
              const signedRest: number =
                restSurface === null
                  ? Infinity
                  : restSurface.signedDistance(
                      rx0,
                      ry0,
                      rz0,
                      input.restPositions,
                      restFieldAt,
                    );
              const fpRest: number = index.gridOf(r)(rx0, ry0, rz0, own);
              const sdFieldRest: number =
                fieldDistance(fpRest, own[0]!, own[1]!, own[2]!);
              cached = new Float64Array([signedRest, sdFieldRest]);
              restCache.set(cacheKey, cached);
            }
            const signedRest: number = cached[0]!;
            const pbdDepth: number = Math.min(clearance, signedRest) - signed;
            if (!(pbdDepth > 0)) continue;
            // Seam-connected regions share joint skinning blends, so a flexed
            // vertex can drift off its rigid carrier field `f_self`; open
            // joint-cut regions (`surface.open`) also need the partner's
            // implicit interior (`f_r >= 0.5`) to reject empty space behind
            // non-planar cut-rim closures. Closed disconnected regions ride
            // independent carriers where Vaillant's crease `f_r = f_self` is
            // already bounded on real skin.
            const needsFieldBound: boolean = geoMap !== null || surface.open;
            let localBudget: number = needsFieldBound ? pbdDepth : Infinity;
            if (needsFieldBound) {
              let distance: number = seamDistance;
              if (geoMap === null) {
                if (r === single)
                  distance = fieldDistance(slopeOf[3]!, fx, fy, fz);
                else {
                  const fp: number = fieldAt(r, x0, y0, z0, other);
                  distance = fieldDistance(fp, other[0]!, other[1]!, other[2]!);
                }
              }
              const fieldDepth: number = Math.min(clearance, cached[1]!) -
                distance;
              localBudget = Math.min(localBudget, fieldDepth, seamBudget);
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
                if (!(peak > 0)) continue;
                for (const w of [a, b, c]) {
                  const ext: number | undefined = rimMap.get(w);
                  if (ext === undefined) continue;
                  const edgeBudget: number = peak - ext;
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
        // Reuse the rim lookup for sparse displacement offsets. Reserve
        // offset zero for corners that stay at their skinned position.
        moves.length = 3;
        entryByVert.clear();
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
          entryByVert.set(v, moves.length);
          moves.push(x - x0, y - y0, z - z0);
        }
        if (moves.length === 3) continue;
        if (selfTris === undefined) selfTris = index.regionTrisOf(self);
        const step: number = selfTris === null
          ? 1
          : implicitOrientationStep(positions, selfTris, entryByVert, moves);
        for (const entry of activeEntries) {
          const offset: number | undefined = entryByVert.get(entry.v);
          if (offset === undefined) continue;
          visit(
            entry.v,
            step * moves[offset]!,
            step * moves[offset + 1]!,
            step * moves[offset + 2]!,
            self,
            entry.budget,
            candidates[self]!,
          );
        }
      }
    }

    function project(
      positions: ArrayLike<number>,
    ): AutoMovieCoreImplicitSkinning.IProjection {
      const moved: number[] = [];
      const displacement: number[] = [];
      forEachShift(
        positions,
        (v: number, dx: number, dy: number, dz: number): void => {
          moved.push(v);
          displacement.push(dx, dy, dz);
        },
      );
      return packImplicitProjection(moved, displacement);
    }
    return { place, needed, forEachShift, project };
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
