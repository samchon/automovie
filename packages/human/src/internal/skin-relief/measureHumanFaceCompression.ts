import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanFaceCompression } from "./IHumanFaceCompression";

/**
 * Measure where and along which direction a mesh's expression targets compress its skin.
 *
 * For each direct expression target (excluding joint-driven correctives and unphysical
 * displacements above `MAX_DISPLACEMENT`), every moved triangle computes its 2D Right
 * Cauchy-Green deformation tensor `C = F^T F` in the rest tangent plane. The smaller
 * eigenvalue gives the principal compressive strain `max(0, 1 - sqrt(lambda_min))` and
 * its eigenvector gives the compression direction perpendicular to which skin buckles.
 *
 * @reference Cerda and Mahadevan 2003, "Geometry and Physics of Wrinkling",
 *   Phys. Rev. Lett. 90, 074302: compressive buckling perpendicular to the axis of shortening.
 * @reference Kuwazuru et al. 2008, "Buckling of facial skin under compression",
 *   Skin Res. Technol. 14: 2 to 14 percent linear compression for facial wrinkle onset to full fold.
 *
 * @param positions Flat rest vertex positions, metres.
 * @param indices Triangle vertex indices.
 * @param targets Morph targets of the mesh, if any.
 */
export function measureHumanFaceCompression(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  targets: readonly IAutoMovieMeshMorphTarget[] | undefined,
): IHumanFaceCompression {
  const vertexCount: number = positions.length / 3;
  const strain: Float32Array = new Float32Array(vertexCount);
  const axis: Float32Array = new Float32Array(3 * vertexCount);
  if (targets === undefined || targets.length === 0 || indices.length === 0)
    return { strain, axis, active: false, hasExpressions: false };

  const triangleCount: number = indices.length / 3;
  const disp: Float64Array = new Float64Array(3 * vertexCount);
  const touchedMark: Uint32Array = new Uint32Array(vertexCount);
  const peakStrain: Float32Array = new Float32Array(vertexCount);
  // Symmetric 3x3 undirected structure tensor per vertex: [m00, m01, m02, m11, m12, m22] = sum w_i a_i a_i^T.
  // Outer products are strictly invariant to eigenvector sign and target order.
  const tensor: Float64Array = new Float64Array(6 * vertexCount);
  const sumWeight: Float64Array = new Float64Array(vertexCount);

  // Build vertex -> incident triangles adjacency once so sparse targets scan only moved triangles.
  const degree: Uint32Array = new Uint32Array(vertexCount);
  for (let i: number = 0; i < indices.length; ++i) ++degree[indices[i]!]!;
  const offset: Uint32Array = new Uint32Array(vertexCount + 1);
  for (let v: number = 0; v < vertexCount; ++v) offset[v + 1] = offset[v]! + degree[v]!;
  const adj: Uint32Array = new Uint32Array(indices.length);
  const fill: Uint32Array = offset.slice();
  for (let t: number = 0; t < triangleCount; ++t) {
    const base: number = 3 * t;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = indices[base + k]!;
      adj[fill[v]!++] = t;
    }
  }
  const triMark: Uint32Array = new Uint32Array(triangleCount);
  const movedVerts: number[] = [];
  let stamp: number = 0;
  let anyActive: boolean = false;
  let hasExpressions: boolean = false;

  for (let ti: number = 0; ti < targets.length; ++ti) {
    const target: IAutoMovieMeshMorphTarget = targets[ti]!;
    // Joint-driven pose correctives carry a driven weight rule; expressions are direct actions.
    if (target.weight !== undefined) continue;
    const tPos: ArrayLike<number> = target.positions;
    const tIdx: ArrayLike<number> | null | undefined = target.indices;
    const rows: number = tIdx ? tIdx.length : Math.min(vertexCount, tPos.length / 3);
    if (rows === 0) {
      hasExpressions = true;
      continue;
    }

    // Reject unphysical displacements (e.g. non-facial whole-body warps).
    let maxDispSq: number = 0;
    for (let r: number = 0; r < rows; ++r) {
      const dx: number = tPos[3 * r]!;
      const dy: number = tPos[3 * r + 1]!;
      const dz: number = tPos[3 * r + 2]!;
      const sq: number = dx * dx + dy * dy + dz * dz;
      if (sq > maxDispSq) maxDispSq = sq;
    }
    if (maxDispSq > MAX_DISPLACEMENT * MAX_DISPLACEMENT) continue;
    hasExpressions = true;
    if (maxDispSq < MIN_DISPLACEMENT * MIN_DISPLACEMENT) continue;

    ++stamp;
    movedVerts.length = 0;
    for (let r: number = 0; r < rows; ++r) {
      const v: number = tIdx ? tIdx[r]! : r;
      if (v >= vertexCount) continue;
      const dx: number = tPos[3 * r]!;
      const dy: number = tPos[3 * r + 1]!;
      const dz: number = tPos[3 * r + 2]!;
      if (dx === 0 && dy === 0 && dz === 0) continue;
      const v3: number = 3 * v;
      disp[v3] = dx;
      disp[v3 + 1] = dy;
      disp[v3 + 2] = dz;
      touchedMark[v] = stamp;
      movedVerts.push(v);
    }

    for (let m: number = 0; m < movedVerts.length; ++m) {
      const mv: number = movedVerts[m]!;
      const start: number = offset[mv]!;
      const end: number = offset[mv + 1]!;
      for (let e: number = start; e < end; ++e) {
        const t: number = adj[e]!;
        if (triMark[t] === stamp) continue;
        triMark[t] = stamp;

        const base: number = 3 * t;
        const ia: number = indices[base]!;
        const ib: number = indices[base + 1]!;
        const ic: number = indices[base + 2]!;
        const a3: number = 3 * ia;
        const b3: number = 3 * ib;
        const c3: number = 3 * ic;

        const e1x: number = positions[b3]! - positions[a3]!;
        const e1y: number = positions[b3 + 1]! - positions[a3 + 1]!;
        const e1z: number = positions[b3 + 2]! - positions[a3 + 2]!;
        const e2x: number = positions[c3]! - positions[a3]!;
        const e2y: number = positions[c3 + 1]! - positions[a3 + 1]!;
        const e2z: number = positions[c3 + 2]! - positions[a3 + 2]!;

        const len1: number = AutoMovieGeometryMath.hypot(e1x, e1y, e1z);
        if (len1 < 1e-9) continue;
        const u1x: number = e1x / len1;
        const u1y: number = e1y / len1;
        const u1z: number = e1z / len1;

        const proj: number = e2x * u1x + e2y * u1y + e2z * u1z;
        const px: number = e2x - proj * u1x;
        const py: number = e2y - proj * u1y;
        const pz: number = e2z - proj * u1z;
        const len2: number = AutoMovieGeometryMath.hypot(px, py, pz);
        if (len2 < 1e-9) continue;
        const u2x: number = px / len2;
        const u2y: number = py / len2;
        const u2z: number = pz / len2;

        // Deformed edge vectors d1 = q_b - q_a, d2 = q_c - q_a.
        const daX: number = touchedMark[ia] === stamp ? disp[a3]! : 0;
        const daY: number = touchedMark[ia] === stamp ? disp[a3 + 1]! : 0;
        const daZ: number = touchedMark[ia] === stamp ? disp[a3 + 2]! : 0;
        const d1x: number = e1x + (touchedMark[ib] === stamp ? disp[b3]! : 0) - daX;
        const d1y: number = e1y + (touchedMark[ib] === stamp ? disp[b3 + 1]! : 0) - daY;
        const d1z: number = e1z + (touchedMark[ib] === stamp ? disp[b3 + 2]! : 0) - daZ;
        const d2x: number = e2x + (touchedMark[ic] === stamp ? disp[c3]! : 0) - daX;
        const d2y: number = e2y + (touchedMark[ic] === stamp ? disp[c3 + 1]! : 0) - daY;
        const d2z: number = e2z + (touchedMark[ic] === stamp ? disp[c3 + 2]! : 0) - daZ;

        // Columns of deformation gradient F = [d1, d2] * D_m^{-1}, where D_m = [[len1, proj], [0, len2]].
        const inv1: number = 1 / len1;
        const inv2: number = 1 / len2;
        const f1x: number = d1x * inv1;
        const f1y: number = d1y * inv1;
        const f1z: number = d1z * inv1;
        const f2x: number = (d2x - proj * f1x) * inv2;
        const f2y: number = (d2y - proj * f1y) * inv2;
        const f2z: number = (d2z - proj * f1z) * inv2;

        // 2x2 Right Cauchy-Green tensor C = F^T F.
        const c11: number = f1x * f1x + f1y * f1y + f1z * f1z;
        const c12: number = f1x * f2x + f1y * f2y + f1z * f2z;
        const c22: number = f2x * f2x + f2y * f2y + f2z * f2z;
        const diff: number = c11 - c22;
        const disc: number = AutoMovieGeometryMath.hypot(diff, 2 * c12);
        const lambdaMin: number = 0.5 * (c11 + c22 - disc);
        const compression: number = 1 - Math.sqrt(Math.max(0, lambdaMin));
        if (compression <= ONSET) continue;

        const level: number = U.smoothstepBetween(ONSET, FULL, compression);
        if (level <= 0) continue;
        anyActive = true;

        // Principal compression eigenvector in rest tangent frame (u1, u2).
        let vx: number;
        let vy: number;
        if (Math.abs(c12) > 1e-12) {
          vx = lambdaMin - c22;
          vy = c12;
        } else if (c11 <= c22) {
          vx = 1;
          vy = 0;
        } else {
          vx = 0;
          vy = 1;
        }
        const vNorm: number = AutoMovieGeometryMath.hypot(vx, vy) || 1;
        vx /= vNorm;
        vy /= vNorm;
        const ax: number = vx * u1x + vy * u2x;
        const ay: number = vx * u1y + vy * u2y;
        const az: number = vx * u1z + vy * u2z;
        const area: number = 0.5 * len1 * len2;
        const w: number = area * level;
        const wxx: number = w * ax * ax;
        const wxy: number = w * ax * ay;
        const wxz: number = w * ax * az;
        const wyy: number = w * ay * ay;
        const wyz: number = w * ay * az;
        const wzz: number = w * az * az;

        for (let k: number = 0; k < 3; ++k) {
          const v: number = k === 0 ? ia : k === 1 ? ib : ic;
          if (level > peakStrain[v]!) peakStrain[v] = level;
          const t6: number = 6 * v;
          tensor[t6]! += wxx;
          tensor[t6 + 1]! += wxy;
          tensor[t6 + 2]! += wxz;
          tensor[t6 + 3]! += wyy;
          tensor[t6 + 4]! += wyz;
          tensor[t6 + 5]! += wzz;
          sumWeight[v]! += w;
        }
      }
    }

    for (let m: number = 0; m < movedVerts.length; ++m) {
      const v3: number = 3 * movedVerts[m]!;
      disp[v3] = 0;
      disp[v3 + 1] = 0;
      disp[v3 + 2] = 0;
    }
  }

  if (!anyActive) return { strain, axis, active: false, hasExpressions };

  // Recover the principal undirected compression axis per active vertex via symmetric 3x3 Jacobi.
  for (let v: number = 0; v < vertexCount; ++v) {
    if (sumWeight[v]! <= 0) continue;
    const t6: number = 6 * v;
    const v3: number = 3 * v;
    principalAxis3x3(
      tensor[t6]!,
      tensor[t6 + 1]!,
      tensor[t6 + 2]!,
      tensor[t6 + 3]!,
      tensor[t6 + 4]!,
      tensor[t6 + 5]!,
      axis,
      v3,
    );
  }

  const neighborSum: Float64Array = new Float64Array(vertexCount);
  const neighborCount: Uint32Array = new Uint32Array(vertexCount);
  for (let t: number = 0; t < triangleCount; ++t) {
    const base: number = 3 * t;
    const a: number = indices[base]!;
    const b: number = indices[base + 1]!;
    const c: number = indices[base + 2]!;
    const sa: number = peakStrain[a]!;
    const sb: number = peakStrain[b]!;
    const sc: number = peakStrain[c]!;
    neighborSum[a]! += sb + sc;
    neighborCount[a]! += 2;
    neighborSum[b]! += sa + sc;
    neighborCount[b]! += 2;
    neighborSum[c]! += sa + sb;
    neighborCount[c]! += 2;
  }
  for (let v: number = 0; v < vertexCount; ++v) {
    const own: number = peakStrain[v]!;
    const deg: number = neighborCount[v]!;
    strain[v] = deg > 0 ? 0.65 * own + 0.35 * (neighborSum[v]! / deg) : own;
  }
  return { strain, axis, active: true, hasExpressions };
}

/** Physiological compressive strain onset below which skin stays smooth (2 percent shortening). */
const ONSET: number = 0.02;

/** Compressive strain at full crease depth (14 percent linear shortening). */
const FULL: number = 0.14;

/** Smallest target displacement worth measuring, metres. */
const MIN_DISPLACEMENT: number = 1e-5;

/** Largest physical displacement of a single facial expression action, metres. */
const MAX_DISPLACEMENT: number = 0.08;

/**
 * Principal unit eigenvector of a symmetric 3x3 positive-semidefinite matrix
 * `[[m00, m01, m02], [m01, m11, m12], [m02, m12, m22]]` via cyclic Jacobi sweeps,
 * with canonical sign and deterministic tie-breaking on equal eigenvalues.
 */
function principalAxis3x3(
  m00: number,
  m01: number,
  m02: number,
  m11: number,
  m12: number,
  m22: number,
  out: Float32Array,
  offset: number,
): void {
  const trace: number = m00 + m11 + m22;
  if (!(trace > 0)) {
    out[offset] = 1;
    out[offset + 1] = 0;
    out[offset + 2] = 0;
    return;
  }
  const a: Float64Array = new Float64Array([
    m00, m01, m02,
    m01, m11, m12,
    m02, m12, m22,
  ]);
  const v: Float64Array = new Float64Array([
    1, 0, 0,
    0, 1, 0,
    0, 0, 1,
  ]);
  const eps: number = 1e-15 * trace;
  for (let sweep: number = 0; sweep < 8; ++sweep) {
    let changed: boolean = false;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]] as const) {
      const apq: number = a[3 * p + q]!;
      if (Math.abs(apq) <= eps) continue;
      changed = true;
      const app: number = a[3 * p + p]!;
      const aqq: number = a[3 * q + q]!;
      const tau: number = (aqq - app) / (2 * apq);
      const t: number = tau >= 0
        ? 1 / (tau + Math.sqrt(1 + tau * tau))
        : -1 / (-tau + Math.sqrt(1 + tau * tau));
      const c: number = 1 / Math.sqrt(1 + t * t);
      const s: number = t * c;
      a[3 * p + p] = app - t * apq;
      a[3 * q + q] = aqq + t * apq;
      a[3 * p + q] = 0;
      a[3 * q + p] = 0;
      const r: number = 3 - p - q;
      const arp: number = a[3 * r + p]!;
      const arq: number = a[3 * r + q]!;
      const nrp: number = c * arp - s * arq;
      const nrq: number = s * arp + c * arq;
      a[3 * r + p] = nrp;
      a[3 * p + r] = nrp;
      a[3 * r + q] = nrq;
      a[3 * q + r] = nrq;
      for (let i: number = 0; i < 3; ++i) {
        const vip: number = v[3 * i + p]!;
        const viq: number = v[3 * i + q]!;
        v[3 * i + p] = c * vip - s * viq;
        v[3 * i + q] = s * vip + c * viq;
      }
    }
    if (!changed) break;
  }

  // Canonicalize each eigenvector sign and select the largest eigenvalue with deterministic tie-breaking.
  const tieTol: number = 1e-12 * trace;
  let bestVal: number = -Infinity;
  let bx: number = 1;
  let by: number = 0;
  let bz: number = 0;
  for (let col: number = 0; col < 3; ++col) {
    const val: number = a[3 * col + col]!;
    let x: number = v[col]!;
    let y: number = v[3 + col]!;
    let z: number = v[6 + col]!;
    const norm: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (norm > 1e-12) {
      x /= norm;
      y /= norm;
      z /= norm;
    } else {
      x = col === 0 ? 1 : 0;
      y = col === 1 ? 1 : 0;
      z = col === 2 ? 1 : 0;
    }
    const flip: boolean = Math.abs(x) > 1e-9
      ? x < 0
      : Math.abs(y) > 1e-9
        ? y < 0
        : z < 0;
    if (flip) {
      x = -x;
      y = -y;
      z = -z;
    }
    const better: boolean = val > bestVal + tieTol
      || (Math.abs(val - bestVal) <= tieTol && (
        x > bx + 1e-9
        || (Math.abs(x - bx) <= 1e-9 && (
          y > by + 1e-9 || (Math.abs(y - by) <= 1e-9 && z > bz)
        ))
      ));
    if (better) {
      bestVal = val;
      bx = x;
      by = y;
      bz = z;
    }
  }
  out[offset] = bx;
  out[offset + 1] = by;
  out[offset + 2] = bz;
}
