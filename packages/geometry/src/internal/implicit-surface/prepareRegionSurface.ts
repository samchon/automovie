import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { FWN_BETA2 } from "../fast-winding/FWN_BETA2";
import { FWN_STRIDE } from "../fast-winding/FWN_STRIDE";
import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";
import { evaluateFastWindingMultipole } from "../fast-winding/evaluateFastWindingMultipole";
import { refitFastWindingNodes } from "../fast-winding/refitFastWindingNodes";
import { signedSolidAngleTriangle } from "../fast-winding/signedSolidAngleTriangle";
import { prepareSeamWeld } from "../mesh-topology/prepareSeamWeld";
import { segmentShare } from "../segment-geometry/segmentShare";
import type { IRegionSurfaceQuery } from "./IRegionSurfaceQuery";

/**
 * Prepare a fixed-topology BVH and order-2 Fast Winding Number surface query
 * for one region's rest surface. Returns `null` when the region has no skin
 * members.
 *
 * Derived from:
 * - Barill, Dickson, Schmidt, Levin & Jacobson (SIGGRAPH 2018), "Fast Winding
 *   Numbers for Soups and Clouds", ACM TOG 37(4), using Van Oosterom &
 *   Strackee (1983) exact leaf solid angles and order-2 dipole/quadrupole/
 *   octupole Taylor expansions (`beta = 2.5`).
 * - Jacobson, Kavan & Sorkine-Hornung (SIGGRAPH 2013), "Robust Inside-Outside
 *   Segmentation using Generalized Winding Numbers" (`w = 0.5` harmonic
 *   minimal-surface closure across open cut rims without synthetic cap faces).
 * - Bottom-up refitted static AABB hierarchy.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the partial refit of a
 * box hierarchy
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the refitted box
 * hierarchy
 */
export function prepareRegionSurface(
  restPositions: ArrayLike<number>,
  members: Int32Array,
  vertexRegions: ArrayLike<number>,
  region: number,
  restFieldGrad: (x: number, y: number, z: number, out: Float64Array) => number,
  indices?: ArrayLike<number> | null,
  restNormals?: ArrayLike<number> | null,
  regionTris?: Int32Array,
): (() => IRegionSurfaceQuery) | null {
  if (members.length === 0) return null;

  if (indices !== undefined && indices !== null && indices.length >= 3) {
    let triA: ArrayLike<number>;
    let triB: ArrayLike<number>;
    let triC: ArrayLike<number>;
    if (regionTris !== undefined) {
      // The caller's fused scan already bucketed the region's triangles in
      // buffer order; de-interleaving repacks the identical sequence.
      const triCount: number = regionTris.length / 3;
      const a: Int32Array = new Int32Array(triCount);
      const b: Int32Array = new Int32Array(triCount);
      const c: Int32Array = new Int32Array(triCount);
      for (let t: number = 0; t < triCount; ++t) {
        a[t] = regionTris[3 * t]!;
        b[t] = regionTris[3 * t + 1]!;
        c[t] = regionTris[3 * t + 2]!;
      }
      triA = a;
      triB = b;
      triC = c;
    } else {
      const scanA: number[] = [];
      const scanB: number[] = [];
      const scanC: number[] = [];
      for (let t: number = 0; t < indices.length; t += 3) {
        const a: number = indices[t]!;
        const b: number = indices[t + 1]!;
        const c: number = indices[t + 2]!;
        if (
          vertexRegions[a] === region &&
          vertexRegions[b] === region &&
          vertexRegions[c] === region
        ) {
          scanA.push(a);
          scanB.push(b);
          scanC.push(c);
        }
      }
      triA = scanA;
      triB = scanB;
      triC = scanC;
    }
    if (triA.length > 0) {
      return prepareTriangleSurface(
        restPositions,
        triA,
        triB,
        triC,
        restFieldGrad,
        restNormals,
      );
    }
  }

  return preparePointSurface(restPositions, members);
}

function pointBoxDist2(
  bounds: Float64Array,
  node: number,
  x: number,
  y: number,
  z: number,
): number {
  const o: number = 6 * node;
  let d2: number = 0;
  if (x < bounds[o]!) {
    const t: number = bounds[o]! - x;
    d2 += t * t;
  } else if (x > bounds[o + 3]!) {
    const t: number = x - bounds[o + 3]!;
    d2 += t * t;
  }
  if (y < bounds[o + 1]!) {
    const t: number = bounds[o + 1]! - y;
    d2 += t * t;
  } else if (y > bounds[o + 4]!) {
    const t: number = y - bounds[o + 4]!;
    d2 += t * t;
  }
  if (z < bounds[o + 2]!) {
    const t: number = bounds[o + 2]! - z;
    d2 += t * t;
  } else if (z > bounds[o + 5]!) {
    const t: number = z - bounds[o + 5]!;
    d2 += t * t;
  }
  return d2;
}

/** Largest error of a winding number at that ratio. */
const WINDING_ERROR: number = 1.3e-3;

/** Exact inverse 4*pi factor converting solid angle (steradians) to winding number. */
const INV_FOUR_PI: number = 1 / (4 * Math.PI);

/**
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the partial refit of a
 * box hierarchy
 */
function prepareTriangleSurface(
  restPositions: ArrayLike<number>,
  rawA: ArrayLike<number>,
  rawB: ArrayLike<number>,
  rawC: ArrayLike<number>,
  restFieldGrad: (x: number, y: number, z: number, out: Float64Array) => number,
  restNormals?: ArrayLike<number> | null,
): () => IRegionSurfaceQuery {
  const triCount: number = rawA.length;
  // Orient triangle normals consistently outward against rest vertex normals
  // when available (falling back to -grad f of the rest field) so CW and CCW
  // meshes agree.
  const restGrad: Float64Array = new Float64Array(3);
  let outwardVote: number = 0;
  const hasNormals: boolean =
    restNormals !== undefined &&
    restNormals !== null &&
    restNormals.length >= restPositions.length;
  for (let t: number = 0; t < triCount; ++t) {
    const a: number = rawA[t]!;
    const b: number = rawB[t]!;
    const c: number = rawC[t]!;
    const ax: number = restPositions[3 * a]!;
    const ay: number = restPositions[3 * a + 1]!;
    const az: number = restPositions[3 * a + 2]!;
    const bx: number = restPositions[3 * b]!;
    const by: number = restPositions[3 * b + 1]!;
    const bz: number = restPositions[3 * b + 2]!;
    const cx: number = restPositions[3 * c]!;
    const cy: number = restPositions[3 * c + 1]!;
    const cz: number = restPositions[3 * c + 2]!;
    const nx: number = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny: number = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (hasNormals) {
      outwardVote +=
        nx *
          (restNormals![3 * a]! +
            restNormals![3 * b]! +
            restNormals![3 * c]!) +
        ny *
          (restNormals![3 * a + 1]! +
            restNormals![3 * b + 1]! +
            restNormals![3 * c + 1]!) +
        nz *
          (restNormals![3 * a + 2]! +
            restNormals![3 * b + 2]! +
            restNormals![3 * c + 2]!);
    } else {
      restFieldGrad(
        (ax + bx + cx) / 3,
        (ay + by + cy) / 3,
        (az + bz + cz) / 3,
        restGrad,
      );
      outwardVote += -(
        nx * restGrad[0]! +
        ny * restGrad[1]! +
        nz * restGrad[2]!
      );
    }
  }
  const orient: number = outwardVote < 0 ? -1 : 1;

  // Detect whether this welded region submesh has any open cut-rim boundary
  // half-edges using zero-string open-addressed integer hashing.
  const numberOf = prepareSeamWeld(triCount);
  function physOf(v: number): number {
    return numberOf(
      restPositions[3 * v]!,
      restPositions[3 * v + 1]!,
      restPositions[3 * v + 2]!,
    );
  }

  let eCap: number = 16;
  while (eCap < triCount * 4) eCap <<= 1;
  let eMask: number = eCap - 1;
  let eSlots: Int32Array = new Int32Array(eCap).fill(-1);
  let eCapArr: number = Math.max(16, triCount * 2);
  let edgeU: Int32Array = new Int32Array(eCapArr);
  let edgeV: Int32Array = new Int32Array(eCapArr);
  let edgeBalance: Int32Array = new Int32Array(eCapArr);
  let edgeCount: number = 0;

  function hash2(u: number, v: number): number {
    return Math.imul(u, 0x9e3779b1) ^ Math.imul(v, 0x85ebca6b);
  }

  function growEdgeArrays(need: number): void {
    const next: number = Math.max(need, eCapArr * 2);
    const nu: Int32Array = new Int32Array(next);
    const nv: Int32Array = new Int32Array(next);
    const nb: Int32Array = new Int32Array(next);
    nu.set(edgeU);
    nv.set(edgeV);
    nb.set(edgeBalance);
    edgeU = nu;
    edgeV = nv;
    edgeBalance = nb;
    eCapArr = next;
  }

  function rehashEdges(): void {
    eCap <<= 1;
    eMask = eCap - 1;
    eSlots = new Int32Array(eCap).fill(-1);
    for (let id: number = 0; id < edgeCount; ++id) {
      let slot: number = hash2(edgeU[id]!, edgeV[id]!) & eMask;
      while (eSlots[slot] !== -1) slot = (slot + 1) & eMask;
      eSlots[slot] = id;
    }
  }

  function recordHalfEdge(u: number, v: number): void {
    const lo: number = u < v ? u : v;
    const hi: number = u < v ? v : u;
    const sign: number = u < v ? 1 : -1;
    if (edgeCount * 2 >= eCap) rehashEdges();
    let slot: number = hash2(lo, hi) & eMask;
    for (;;) {
      const id: number = eSlots[slot]!;
      if (id === -1) {
        const nid: number = edgeCount++;
        if (nid >= eCapArr) growEdgeArrays(nid + 1);
        edgeU[nid] = lo;
        edgeV[nid] = hi;
        edgeBalance[nid] = sign;
        eSlots[slot] = nid;
        return;
      }
      if (edgeU[id] === lo && edgeV[id] === hi) {
        edgeBalance[id] = edgeBalance[id]! + sign;
        return;
      }
      slot = (slot + 1) & eMask;
    }
  }

  const triVerts: Int32Array = new Int32Array(3 * triCount);
  const restBounds: Float64Array = new Float64Array(6 * triCount);
  for (let t: number = 0; t < triCount; ++t) {
    const a: number = rawA[t]!;
    const b: number = orient > 0 ? rawB[t]! : rawC[t]!;
    const c: number = orient > 0 ? rawC[t]! : rawB[t]!;
    triVerts[3 * t] = a;
    triVerts[3 * t + 1] = b;
    triVerts[3 * t + 2] = c;
    const pa: number = physOf(a);
    const pb: number = physOf(b);
    const pc: number = physOf(c);
    recordHalfEdge(pa, pb);
    recordHalfEdge(pb, pc);
    recordHalfEdge(pc, pa);
    const o: number = 6 * t;
    for (let k: number = 0; k < 3; ++k) {
      const va: number = restPositions[3 * a + k]!;
      const vb: number = restPositions[3 * b + k]!;
      const vc: number = restPositions[3 * c + k]!;
      restBounds[o + k] = Math.min(va, vb, vc);
      restBounds[o + 3 + k] = Math.max(va, vb, vc);
    }
  }

  let open: boolean = false;
  for (let id: number = 0; id < edgeCount; ++id) {
    if (edgeBalance[id] !== 0) {
      open = true;
      break;
    }
  }

  // Directions depend on the query and the posed vertex. Attribute copies
  // welded for edge counting may move apart, so index the original ids.
  const localSlots: Int32Array = new Int32Array(triVerts.length);
  const slotOf: Map<number, number> = new Map();
  for (let i: number = 0; i < triVerts.length; ++i) {
    const v: number = triVerts[i]!;
    let slot: number | undefined = slotOf.get(v);
    if (slot === undefined) {
      slot = slotOf.size;
      slotOf.set(v, slot);
    }
    localSlots[i] = slot;
  }
  const localCount: number = slotOf.size;
  const source: Int32Array = Int32Array.from(slotOf.keys());
  const bvh = buildFastWindingBvh(triCount, restBounds);

  return function instantiate(): IRegionSurfaceQuery {
    const nodeBounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
    const fwn: Float64Array = new Float64Array(FWN_STRIDE * bvh.nodeCount);
    const stack: Int32Array = new Int32Array(64);
    const distStack: Float64Array = new Float64Array(64);
    const leafTri: Float64Array = new Float64Array(bvh.maxLeafCount * 12);

    const positions: Float64Array = new Float64Array(3 * localCount);
    const moved: Uint8Array = new Uint8Array(localCount);
    const dirty: Uint8Array = new Uint8Array(bvh.nodeCount);
    let initialized: boolean = false;

    function refit(input: ArrayLike<number>): void {
      // Partial refit knowing the exact moved vertices, even if their bounds
      // did not change, because a leaf's winding moments depend on every corner.
      let changes: number = 0;
      for (let slot: number = 0; slot < localCount; ++slot) {
        const offset: number = 3 * source[slot]!;
        const x: number = input[offset]!;
        const y: number = input[offset + 1]!;
        const z: number = input[offset + 2]!;
        const at: number = 3 * slot;
        if (initialized && Object.is(positions[at], x) &&
            Object.is(positions[at + 1], y) && Object.is(positions[at + 2], z)) {
          moved[slot] = 0;
          continue;
        }
        positions[at] = x;
        positions[at + 1] = y;
        positions[at + 2] = z;
        moved[slot] = 1;
        ++changes;
      }
      if (changes === 0) return;
      initialized = true;
      refitFastWindingNodes(
        bvh,
        localSlots,
        positions,
        nodeBounds,
        fwn,
        leafTri,
        changes < localCount,
        moved,
        dirty,
      );
    }

    const directions: Float64Array = new Float64Array(3 * localCount);
    const stamps: Uint32Array = new Uint32Array(localCount);
    let query: number = 0;
    function direction(
      corner: number,
      positions: ArrayLike<number>,
      px: number,
      py: number,
      pz: number,
    ): number {
      const slot: number = localSlots[corner]!;
      const offset: number = 3 * slot;
      if (stamps[slot] === query) return offset;
      const v: number = 3 * triVerts[corner]!;
      const x: number = positions[v]! - px;
      const y: number = positions[v + 1]! - py;
      const z: number = positions[v + 2]! - pz;
      const d2: number = x * x + y * y + z * z;
      const length: number =
        d2 > 1e-200 && d2 < 1e200 ? Math.sqrt(d2) : hypotBinary64(x, y, z);
      if (length === 0) return -1;
      const inv: number = 1 / length;
      directions[offset] = x * inv;
      directions[offset + 1] = y * inv;
      directions[offset + 2] = z * inv;
      stamps[slot] = query;
      return offset;
    }

    function windingNumber(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
    ): number {
      if (++query > 0xffffffff) {
        stamps.fill(0);
        query = 1;
      }
      let omega: number = 0;
      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        const fo: number = FWN_STRIDE * node;
        const qx: number = px - fwn[fo + 1]!;
        const qy: number = py - fwn[fo + 2]!;
        const qz: number = pz - fwn[fo + 3]!;
        const q2: number = qx * qx + qy * qy + qz * qz;
        if (q2 > FWN_BETA2 * fwn[fo + 26]!) {
          const contrib: number | null = evaluateFastWindingMultipole(
            fwn,
            fo,
            qx,
            qy,
            qz,
            q2,
          );
          if (contrib !== null) {
            omega += contrib;
            continue;
          }
        }
        const c: number = bvh.count[node]!;
        if (c > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + c; ++k) {
            const t: number = bvh.order[k]!;
            const a: number = direction(3 * t, positions, px, py, pz);
            const b: number = direction(3 * t + 1, positions, px, py, pz);
            const ci: number = direction(3 * t + 2, positions, px, py, pz);
            if (a >= 0 && b >= 0 && ci >= 0)
              omega += signedSolidAngleTriangle(directions, a, b, ci);
          }
        } else {
          stack[sp++] = bvh.right[node]!;
          stack[sp++] = bvh.left[node]!;
        }
      }
      return omega * INV_FOUR_PI;
    }

    function signedDistance(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      _fieldGrad?: Parameters<IRegionSurfaceQuery["signedDistance"]>[4],
      limit: number = Infinity,
    ): number {
      // The winding number scales the distance, so it tells how far away a
      // triangle can still bring the result below the limit. The search then
      // starts from that radius and prunes every farther node.
      const w: number = windingNumber(px, py, pz, positions);
      const scale: number = Math.max(-1, Math.min(1, 1 - 2 * w));
      // The margin keeps a distance that rounds onto the limit in the search.
      const reach: number = scale > 0 ? limit / scale * (1 + 1e-12) : Infinity;
      const nearest: number = nearestDistance2(
        px,
        py,
        pz,
        positions,
        reach * reach,
      );
      if (nearest === reach * reach) return Infinity;
      const dist: number = Math.sqrt(nearest);
      return scale * dist;
    }

    function clears(
      px: number,
      py: number,
      pz: number,
      radius: number,
      positions: ArrayLike<number>,
      limit: number,
    ): boolean {
      // Conservative binary64 relative rounding slack (`1e-12`, dimensionless,
      // matching `weldDistance(1)`) so distance checks in metres never miss a
      // triangle within `radius + limit` due to floating-point rounding.
      const ROUNDING_SLACK: number = 1e-12;
      // No point is farther than its distance, so a near triangle decides.
      if (
        touches(px, py, pz, positions, (radius + limit) * (1 + ROUNDING_SLACK))
      )
        return false;
      const most: number = windingNumber(px, py, pz, positions) +
        radius * windingSlope(px, py, pz, radius) + 2 * WINDING_ERROR;
      const scale: number = Math.min(1, 1 - 2 * most);
      if (!(scale > 0)) return false;
      return !touches(
        px,
        py,
        pz,
        positions,
        (radius + limit / scale) * (1 + ROUNDING_SLACK),
      );
    }

    /**
     * Bound how fast the winding number changes per metre anywhere in a ball.
     *
     * Derived: an oriented area `dA` seen from a distance `s` spans the solid angle
     * `n . q / s^3 dA`, whose gradient is `2 dA / s^3` at most. No area of a node is
     * closer to the ball than its box.
     */
    function windingSlope(
      px: number,
      py: number,
      pz: number,
      radius: number,
    ): number {
      let slope: number = 0;
      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        const distance: number = Math.sqrt(pointBoxDist2(nodeBounds, node, px, py, pz)) -
          radius;
        const leaf: boolean = bvh.count[node]! > 0;
        // A node as wide as its distance gains little from being opened.
        if (
          distance > 0 &&
          (leaf ||
          fwn[FWN_STRIDE * node +
          26]! < distance * distance)
        )
          slope += fwn[FWN_STRIDE * node]! / (distance * distance * distance);
        else if (leaf) return Infinity;
        else {
          stack[sp++] = bvh.right[node]!;
          stack[sp++] = bvh.left[node]!;
        }
      }
      return slope / (2 * Math.PI);
    }

    /** Whether a triangle comes closer to a point than `reach`. */
    function touches(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      reach: number,
    ): boolean {
      const reach2: number = reach * reach;
      return nearestDistance2(px, py, pz, positions, reach2, reach2) < reach2;
    }

    /**
     * Squared distance to the closest triangle, or `reach2` when none is closer than
     * that. Any triangle closer than `enough2` ends the search with its own distance.
     */
    function nearestDistance2(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      reach2: number,
      enough2: number = 0,
    ): number {
      let bestDist2: number = reach2;
      let sp: number = 0;
      const rootD: number = pointBoxDist2(nodeBounds, 0, px, py, pz);
      if (rootD < bestDist2) {
        stack[0] = 0;
        distStack[0] = rootD;
        sp = 1;
      }
      while (sp > 0) {
        --sp;
        if (distStack[sp]! >= bestDist2) continue;
        const node: number = stack[sp]!;
        const c: number = bvh.count[node]!;
        if (c > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + c; ++k) {
            const t: number = bvh.order[k]!;
            const a: number = 3 * triVerts[3 * t]!;
            const b: number = 3 * triVerts[3 * t + 1]!;
            const ci: number = 3 * triVerts[3 * t + 2]!;
            const d2: number = pointTriangleDistance2(
              px,
              py,
              pz,
              positions[a]!,
              positions[a + 1]!,
              positions[a + 2]!,
              positions[b]!,
              positions[b + 1]!,
              positions[b + 2]!,
              positions[ci]!,
              positions[ci + 1]!,
              positions[ci + 2]!,
            );
            if (d2 < bestDist2) bestDist2 = d2;
          }
          if (bestDist2 < enough2) return bestDist2;
        } else {
          const l: number = bvh.left[node]!;
          const r: number = bvh.right[node]!;
          const dl: number = pointBoxDist2(nodeBounds, l, px, py, pz);
          const dr: number = pointBoxDist2(nodeBounds, r, px, py, pz);
          if (dl < dr) {
            if (dr < bestDist2) {
              stack[sp] = r;
              distStack[sp] = dr;
              ++sp;
            }
            if (dl < bestDist2) {
              stack[sp] = l;
              distStack[sp] = dl;
              ++sp;
            }
          } else {
            if (dl < bestDist2) {
              stack[sp] = l;
              distStack[sp] = dl;
              ++sp;
            }
            if (dr < bestDist2) {
              stack[sp] = r;
              distStack[sp] = dr;
              ++sp;
            }
          }
        }
      }

      return bestDist2;
    }

    return { open, refit, signedDistance, clears };
  };
}

/**
 * Squared distance from point `(px, py, pz)` to triangle ABC (Ericson 2005,
 * section 5.1.5, `ClosestPtPointTriangle`), omitting barycentric weight writes.
 */
function pointTriangleDistance2(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): number {
  const abx: number = bx - ax;
  const aby: number = by - ay;
  const abz: number = bz - az;
  const acx: number = cx - ax;
  const acy: number = cy - ay;
  const acz: number = cz - az;
  const apx: number = px - ax;
  const apy: number = py - ay;
  const apz: number = pz - az;
  const d1: number = abx * apx + aby * apy + abz * apz;
  const d2: number = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;
  const bpx: number = px - bx;
  const bpy: number = py - by;
  const bpz: number = pz - bz;
  const d3: number = abx * bpx + aby * bpy + abz * bpz;
  const d4: number = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return bpx * bpx + bpy * bpy + bpz * bpz;
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const along: number = d1 / (d1 - d3);
    const dx: number = apx - along * abx;
    const dy: number = apy - along * aby;
    const dz: number = apz - along * abz;
    return dx * dx + dy * dy + dz * dz;
  }
  const cpx: number = px - cx;
  const cpy: number = py - cy;
  const cpz: number = pz - cz;
  const d5: number = abx * cpx + aby * cpy + abz * cpz;
  const d6: number = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return cpx * cpx + cpy * cpy + cpz * cpz;
  let v: number;
  let w: number;
  const vb: number = d5 * d2 - d1 * d6;
  const va: number = d3 * d6 - d5 * d4;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    v = 0;
    w = d2 / (d2 - d6);
  } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    v = 1 - w;
  } else {
    const total: number = va + vb + vc;
    if (total > 0) {
      v = vb / total;
      w = vc / total;
    } else {
      const bcx: number = cx - bx;
      const bcy: number = cy - by;
      const bcz: number = cz - bz;
      const ab: number = segmentShare(d1, abx * abx + aby * aby + abz * abz);
      const bc: number = segmentShare(
        bcx * bpx + bcy * bpy + bcz * bpz,
        bcx * bcx + bcy * bcy + bcz * bcz,
      );
      const ac: number = segmentShare(d2, acx * acx + acy * acy + acz * acz);
      const x1: number = apx - ab * abx;
      const y1: number = apy - ab * aby;
      const z1: number = apz - ab * abz;
      const onAb: number = x1 * x1 + y1 * y1 + z1 * z1;
      const x2: number = bpx - bc * bcx;
      const y2: number = bpy - bc * bcy;
      const z2: number = bpz - bc * bcz;
      const onBc: number = x2 * x2 + y2 * y2 + z2 * z2;
      const x3: number = apx - ac * acx;
      const y3: number = apy - ac * acy;
      const z3: number = apz - ac * acz;
      const onAc: number = x3 * x3 + y3 * y3 + z3 * z3;
      if (onAc < onAb && onAc < onBc) return onAc;
      return onBc < onAb ? onBc : onAb;
    }
  }
  const x: number = apx - v * abx - w * acx;
  const y: number = apy - v * aby - w * acy;
  const z: number = apz - v * abz - w * acz;
  return x * x + y * y + z * z;
}

/** Point-cloud fallback when triangle indices are not supplied. */
function preparePointSurface(
  restPositions: ArrayLike<number>,
  members: Int32Array,
): () => IRegionSurfaceQuery {
  const n: number = members.length;
  const restBounds: Float64Array = new Float64Array(6 * n);
  for (let i: number = 0; i < n; ++i) {
    const v: number = members[i]!;
    const x: number = restPositions[3 * v]!;
    const y: number = restPositions[3 * v + 1]!;
    const z: number = restPositions[3 * v + 2]!;
    restBounds[6 * i] = x;
    restBounds[6 * i + 1] = y;
    restBounds[6 * i + 2] = z;
    restBounds[6 * i + 3] = x;
    restBounds[6 * i + 4] = y;
    restBounds[6 * i + 5] = z;
  }
  const bvh = buildFastWindingBvh(n, restBounds);

  return function instantiate(): IRegionSurfaceQuery {
    const nodeBounds: Float64Array = new Float64Array(6 * bvh.nodeCount);
    const stack: Int32Array = new Int32Array(64);
    const grad: Float64Array = new Float64Array(3);

    function refit(positions: ArrayLike<number>): void {
      for (let i: number = bvh.nodeCount - 1; i >= 0; --i) {
        const o: number = 6 * i;
        const c: number = bvh.count[i]!;
        if (c > 0) {
          let minX: number = Infinity;
          let minY: number = Infinity;
          let minZ: number = Infinity;
          let maxX: number = -Infinity;
          let maxY: number = -Infinity;
          let maxZ: number = -Infinity;
          const s: number = bvh.start[i]!;
          for (let k: number = s; k < s + c; ++k) {
            const v: number = members[bvh.order[k]!]!;
            const vx: number = positions[3 * v]!;
            const vy: number = positions[3 * v + 1]!;
            const vz: number = positions[3 * v + 2]!;
            if (vx < minX) minX = vx;
            if (vx > maxX) maxX = vx;
            if (vy < minY) minY = vy;
            if (vy > maxY) maxY = vy;
            if (vz < minZ) minZ = vz;
            if (vz > maxZ) maxZ = vz;
          }
          nodeBounds[o] = minX;
          nodeBounds[o + 1] = minY;
          nodeBounds[o + 2] = minZ;
          nodeBounds[o + 3] = maxX;
          nodeBounds[o + 4] = maxY;
          nodeBounds[o + 5] = maxZ;
        } else {
          const l: number = 6 * bvh.left[i]!;
          const r: number = 6 * bvh.right[i]!;
          nodeBounds[o] = Math.min(nodeBounds[l]!, nodeBounds[r]!);
          nodeBounds[o + 1] = Math.min(nodeBounds[l + 1]!, nodeBounds[r + 1]!);
          nodeBounds[o + 2] = Math.min(nodeBounds[l + 2]!, nodeBounds[r + 2]!);
          nodeBounds[o + 3] = Math.max(nodeBounds[l + 3]!, nodeBounds[r + 3]!);
          nodeBounds[o + 4] = Math.max(nodeBounds[l + 4]!, nodeBounds[r + 4]!);
          nodeBounds[o + 5] = Math.max(nodeBounds[l + 5]!, nodeBounds[r + 5]!);
        }
      }
    }

    function signedDistance(
      px: number,
      py: number,
      pz: number,
      positions: ArrayLike<number>,
      fieldGrad?: (
        x: number,
        y: number,
        z: number,
        out: Float64Array,
      ) => number,
    ): number {
      let bestDist2: number = Infinity;
      let bestV: number = -1;
      let sp: number = 0;
      stack[sp++] = 0;
      while (sp > 0) {
        const node: number = stack[--sp]!;
        if (pointBoxDist2(nodeBounds, node, px, py, pz) >= bestDist2) continue;
        const c: number = bvh.count[node]!;
        if (c > 0) {
          const s: number = bvh.start[node]!;
          for (let k: number = s; k < s + c; ++k) {
            const v: number = members[bvh.order[k]!]!;
            const dx: number = px - positions[3 * v]!;
            const dy: number = py - positions[3 * v + 1]!;
            const dz: number = pz - positions[3 * v + 2]!;
            const d2: number = dx * dx + dy * dy + dz * dz;
            if (d2 < bestDist2) {
              bestDist2 = d2;
              bestV = v;
            }
          }
        } else {
          const l: number = bvh.left[node]!;
          const r: number = bvh.right[node]!;
          const dl: number = pointBoxDist2(nodeBounds, l, px, py, pz);
          const dr: number = pointBoxDist2(nodeBounds, r, px, py, pz);
          if (dl < dr) {
            if (dr < bestDist2) stack[sp++] = r;
            if (dl < bestDist2) stack[sp++] = l;
          } else {
            if (dl < bestDist2) stack[sp++] = l;
            if (dr < bestDist2) stack[sp++] = r;
          }
        }
      }
      if (bestV < 0 || fieldGrad === undefined) return Math.sqrt(bestDist2);
      const ux: number = positions[3 * bestV]!;
      const uy: number = positions[3 * bestV + 1]!;
      const uz: number = positions[3 * bestV + 2]!;
      fieldGrad(ux, uy, uz, grad);
      const gLen: number = hypotBinary64(grad[0]!, grad[1]!, grad[2]!);
      if (!(gLen > 0)) return Math.sqrt(bestDist2);
      const nx: number = -grad[0]! / gLen;
      const ny: number = -grad[1]! / gLen;
      const nz: number = -grad[2]! / gLen;
      return (px - ux) * nx + (py - uy) * ny + (pz - uz) * nz;
    }

    // Its points answer from one search each, so it certifies no ball.
    return { open: false, refit, signedDistance, clears: (): boolean => false };
  };
}
