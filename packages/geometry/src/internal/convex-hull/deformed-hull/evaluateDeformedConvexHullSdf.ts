import type { IDeformedConvexHullSdfInput } from "./IDeformedConvexHullSdfInput";
import type { IDeformedConvexHullSdfResult } from "./IDeformedConvexHullSdfResult";

const MIN_SQ_NORM: number = Number.EPSILON * Number.EPSILON;

/**
 * Evaluate exact signed distances from 3D query points to a deformed convex
 * hull without rerunning Quickhull.
 *
 * Ported to binary64 from `google/GNM` (`786bc242b0c3`, Apache-2.0,
 * `gnm/prediction/fitter/losses/convex_hull.py:124-215`): pre-normalizes face
 * edges before the cross product so sub-millimetre triangles keep unit normals,
 * re-orients each face normal outward against the dynamic hull centroid, and
 * computes exact support offsets `h_t = max_u (n_t · v_u)` over all unique
 * hull vertices so bulging vertices stay enclosed.
 *
 * @reference [GNM](https://github.com/google/GNM): the signed distance to a deformed
 * hull
 */
export function evaluateDeformedConvexHullSdf(
  input: IDeformedConvexHullSdfInput,
): IDeformedConvexHullSdfResult {
  const { hull, vertices, queryPoints, outDistances } = input;
  const { hullTriangles, hullVertexIndices } = hull;
  const faceCount: number = (hullTriangles.length / 3) | 0;
  const uniqueCount: number = hullVertexIndices.length;
  const queryCount: number = (queryPoints.length / 3) | 0;
  const distances: Float64Array =
    outDistances !== undefined && outDistances.length >= queryCount
      ? outDistances
      : new Float64Array(queryCount);

  if (faceCount === 0 || uniqueCount === 0) {
    distances.fill(0, 0, queryCount);
    return {
      distances,
      allDegenerate: true,
      degenerateFaceCount: faceCount,
    };
  }

  // Dynamic centroid and contiguous cache-hot unique vertex coordinates in one pass.
  const uniquePos: Float64Array = new Float64Array(3 * uniqueCount);
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  for (let u: number = 0; u < uniqueCount; ++u) {
    const o: number = 3 * hullVertexIndices[u]!;
    const vx: number = vertices[o]!;
    const vy: number = vertices[o + 1]!;
    const vz: number = vertices[o + 2]!;
    uniquePos[3 * u] = vx;
    uniquePos[3 * u + 1] = vy;
    uniquePos[3 * u + 2] = vz;
    cx += vx;
    cy += vy;
    cz += vz;
  }
  const invU: number = 1 / uniqueCount;
  cx *= invU;
  cy *= invU;
  cz *= invU;

  // Packed valid half-spaces [nx, ny, nz, supportOffset].
  const planes: Float64Array = new Float64Array(4 * faceCount);
  let validCount: number = 0;
  let degenerateFaceCount: number = 0;

  for (let t: number = 0; t < faceCount; ++t) {
    const f: number = 3 * t;
    const o0: number = 3 * hullTriangles[f]!;
    const o1: number = 3 * hullTriangles[f + 1]!;
    const o2: number = 3 * hullTriangles[f + 2]!;

    const v0x: number = vertices[o0]!;
    const v0y: number = vertices[o0 + 1]!;
    const v0z: number = vertices[o0 + 2]!;

    const e1x: number = vertices[o1]! - v0x;
    const e1y: number = vertices[o1 + 1]! - v0y;
    const e1z: number = vertices[o1 + 2]! - v0z;
    const e1Sq: number = e1x * e1x + e1y * e1y + e1z * e1z;

    const e2x: number = vertices[o2]! - v0x;
    const e2y: number = vertices[o2 + 1]! - v0y;
    const e2z: number = vertices[o2 + 2]! - v0z;
    const e2Sq: number = e2x * e2x + e2y * e2y + e2z * e2z;

    if (e1Sq <= MIN_SQ_NORM || e2Sq <= MIN_SQ_NORM) {
      ++degenerateFaceCount;
      continue;
    }

    // Pre-normalize edges before cross product so collinearity is scale-invariant.
    const invE1: number = 1 / Math.sqrt(e1Sq);
    const u1x: number = e1x * invE1;
    const u1y: number = e1y * invE1;
    const u1z: number = e1z * invE1;

    const invE2: number = 1 / Math.sqrt(e2Sq);
    const u2x: number = e2x * invE2;
    const u2y: number = e2y * invE2;
    const u2z: number = e2z * invE2;

    const rx: number = u1y * u2z - u1z * u2y;
    const ry: number = u1z * u2x - u1x * u2z;
    const rz: number = u1x * u2y - u1y * u2x;
    const rSq: number = rx * rx + ry * ry + rz * rz;
    if (rSq <= MIN_SQ_NORM) {
      ++degenerateFaceCount;
      continue;
    }

    const invR: number = 1 / Math.sqrt(rSq);
    let nx: number = rx * invR;
    let ny: number = ry * invR;
    let nz: number = rz * invR;

    // Orient normal outward from dynamic hull centroid.
    const outwardDot: number =
      nx * (v0x - cx) + ny * (v0y - cy) + nz * (v0z - cz);
    if (outwardDot < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }

    // Exact support offset h_t = max_u (n_t · v_u) over all unique hull vertices.
    let support: number = -Infinity;
    for (let u: number = 0, uo: number = 0; u < uniqueCount; ++u, uo += 3) {
      const dot: number =
        nx * uniquePos[uo]! + ny * uniquePos[uo + 1]! + nz * uniquePos[uo + 2]!;
      if (dot > support) support = dot;
    }

    const p: number = 4 * validCount;
    planes[p] = nx;
    planes[p + 1] = ny;
    planes[p + 2] = nz;
    planes[p + 3] = support;
    ++validCount;
  }

  if (validCount === 0) {
    distances.fill(0, 0, queryCount);
    return {
      distances,
      allDegenerate: true,
      degenerateFaceCount,
    };
  }

  for (let q: number = 0; q < queryCount; ++q) {
    const qo: number = 3 * q;
    const qx: number = queryPoints[qo]!;
    const qy: number = queryPoints[qo + 1]!;
    const qz: number = queryPoints[qo + 2]!;
    let worst: number = -Infinity;
    for (let p: number = 0; p < validCount; ++p) {
      const po: number = 4 * p;
      const d: number =
        planes[po]! * qx +
        planes[po + 1]! * qy +
        planes[po + 2]! * qz -
        planes[po + 3]!;
      if (d > worst) worst = d;
    }
    distances[q] = worst;
  }

  return {
    distances,
    allDegenerate: false,
    degenerateFaceCount,
  };
}
