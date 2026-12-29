import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";
import type { IHumanStageWitnessOpening } from "./IHumanStageWitnessOpening";

/**
 * Inspect an opening's physical passage depth (via first-hit ray tracing so a
 * front plug cannot be masked by an intact back shell), local floor orientation,
 * and connected cyclically-ordered rim loop on the physical mesh graph.
 */
export function inspectHumanStageOpening(
  stage: HumanStageWitnessStage,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  physicalVertexOf: Int32Array,
  physicalPositions: readonly AutoMovieVector3Tuple[],
  physicalAdjacency: readonly (readonly number[])[],
  opening: IHumanStageWitnessOpening,
  findings: IHumanStageWitnessFinding[],
): void {
  const [cx, cy, cz] = opening.center;
  const rawAxisLen: number = AutoMovieGeometryMath.hypot(
    opening.axis[0],
    opening.axis[1],
    opening.axis[2],
  );
  if (rawAxisLen <= 1e-12) return;
  const ax: number = opening.axis[0] / rawAxisLen;
  const ay: number = opening.axis[1] / rawAxisLen;
  const az: number = opening.axis[2] / rawAxisLen;
  const [uAxis, vAxis] = orthonormalBasis(ax, ay, az);

  // Cast a deterministic first-hit ray bundle starting slightly in front of `center`
  // so any blocking plug right at depth 0 intercepts the ray before reaching the back shell.
  const startEps: number = Math.min(1e-4, 0.05 * Math.max(opening.minDepth, 1e-4));
  const boreOffset: number = 0.3 * opening.radius;
  const rayOffsets: readonly (readonly [number, number])[] = [
    [0, 0],
    [boreOffset, 0],
    [-boreOffset, 0],
    [0, boreOffset],
    [0, -boreOffset],
  ];

  const triCount: number = Math.floor(indices.length / 3);
  let maxReachableDepth: number = -Infinity;
  let deepestHitNormalDot: number = 0;
  let hadRayHit: boolean = false;

  for (let r: number = 0; r < rayOffsets.length; ++r) {
    const [du, dv] = rayOffsets[r]!;
    const ox: number = cx - startEps * ax + du * uAxis[0] + dv * vAxis[0];
    const oy: number = cy - startEps * ay + du * uAxis[1] + dv * vAxis[1];
    const oz: number = cz - startEps * az + du * uAxis[2] + dv * vAxis[2];
    let bestT: number = Infinity;
    let bestNormalDot: number = 0;
    for (let t: number = 0; t < triCount; ++t) {
      const hit = rayHitsTriangle(
        ox,
        oy,
        oz,
        ax,
        ay,
        az,
        positions,
        indices[3 * t]!,
        indices[3 * t + 1]!,
        indices[3 * t + 2]!,
      );
      if (hit !== null && hit.t < bestT) {
        bestT = hit.t;
        bestNormalDot = hit.normalDotAxis;
      }
    }
    if (bestT < Infinity) {
      hadRayHit = true;
      const depth: number = bestT - startEps;
      if (depth > maxReachableDepth) {
        maxReachableDepth = depth;
        deepestHitNormalDot = bestNormalDot;
      }
    }
  }

  // Count interior vertices only up to the first-hit depth so back-shell vertices
  // behind a front plug are never counted as cavity interior.
  const r2: number = opening.radius * opening.radius;
  const maxAllowedDepth: number = hadRayHit ? maxReachableDepth + 1e-4 : -Infinity;
  const vertexCount: number = Math.floor(positions.length / 3);
  let maxVertexDepth: number = -Infinity;
  let interiorCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const dx: number = positions[3 * v]! - cx;
    const dy: number = positions[3 * v + 1]! - cy;
    const dz: number = positions[3 * v + 2]! - cz;
    const depth: number = dx * ax + dy * ay + dz * az;
    if (depth <= 0 || depth > maxAllowedDepth) continue;
    const rx: number = dx - depth * ax;
    const ry: number = dy - depth * ay;
    const rz: number = dz - depth * az;
    if (rx * rx + ry * ry + rz * rz <= r2) {
      if (depth > maxVertexDepth) maxVertexDepth = depth;
      if (depth >= 0.5 * opening.minDepth) ++interiorCount;
    }
  }

  const effectiveDepth: number = hadRayHit
    ? Math.min(maxReachableDepth, Math.max(0, maxVertexDepth))
    : 0;
  const minSamples: number = opening.minInteriorSamples ?? 1;
  if (!hadRayHit || effectiveDepth < opening.minDepth || interiorCount < minSamples) {
    findings.push({
      stage,
      kind: "lostOpening",
      side: opening.side,
      feature: opening.feature,
      detail: `Opening ${opening.feature} (${opening.side}) first-hit passage depth ${(Math.max(0, effectiveDepth) * 1000).toFixed(3)} mm with ${interiorCount} reachable interior samples (required >= ${(opening.minDepth * 1000).toFixed(3)} mm and >= ${minSamples} samples).`,
      measured: Math.max(0, effectiveDepth),
      limit: opening.minDepth,
    });
  } else if (deepestHitNormalDot > 1e-6) {
    // At the floor of an open cavity, the outward normal should face back out (-axis),
    // so dot(normal, axis) < 0; positive dot means the floor faces away from the opening.
    findings.push({
      stage,
      kind: "reversedFace",
      side: opening.side,
      feature: opening.feature,
      detail: `Opening ${opening.feature} (${opening.side}) cavity floor normal points inward along opening axis (dot=${deepestHitNormalDot.toFixed(4)}).`,
      measured: deepestHitNormalDot,
      limit: 0,
    });
  }

  if (opening.orderedRim !== undefined && opening.orderedRim.length >= 3) {
    inspectOrderedRim(
      stage,
      positions,
      physicalVertexOf,
      physicalPositions,
      physicalAdjacency,
      opening,
      uAxis,
      vAxis,
      findings,
    );
  }
}

function inspectOrderedRim(
  stage: HumanStageWitnessStage,
  positions: ArrayLike<number>,
  physicalVertexOf: Int32Array,
  physicalPositions: readonly AutoMovieVector3Tuple[],
  physicalAdjacency: readonly (readonly number[])[],
  opening: IHumanStageWitnessOpening,
  uAxis: AutoMovieVector3Tuple,
  vAxis: AutoMovieVector3Tuple,
  findings: IHumanStageWitnessFinding[],
): void {
  const rim: readonly AutoMovieVector3Tuple[] = opening.orderedRim!;
  const tol: number = opening.rimTolerance ?? 0.002;
  const tol2: number = tol * tol;
  const vertexCount: number = Math.floor(positions.length / 3);
  let worstRimDist: number = 0;
  const matchedPhysical: number[] = [];

  for (let k: number = 0; k < rim.length; ++k) {
    const [rx, ry, rz] = rim[k]!;
    let bestDist2: number = Infinity;
    let bestVertex: number = -1;
    let bestPv: number = -1;
    for (let v: number = 0; v < vertexCount; ++v) {
      const dx: number = positions[3 * v]! - rx;
      const dy: number = positions[3 * v + 1]! - ry;
      const dz: number = positions[3 * v + 2]! - rz;
      const d2: number = dx * dx + dy * dy + dz * dz;
      if (d2 < bestDist2) {
        bestDist2 = d2;
        bestVertex = v;
        bestPv = physicalVertexOf[v]!;
      }
    }
    const dist: number = bestVertex >= 0
      ? AutoMovieGeometryMath.hypot(
          positions[3 * bestVertex]! - rx,
          positions[3 * bestVertex + 1]! - ry,
          positions[3 * bestVertex + 2]! - rz,
        )
      : Infinity;
    if (dist > worstRimDist) worstRimDist = dist;
    if (bestDist2 <= tol2 && bestPv >= 0) matchedPhysical.push(bestPv);
  }

  if (worstRimDist > tol) {
    findings.push({
      stage,
      kind: "rimOrder",
      side: opening.side,
      feature: opening.feature,
      detail: `Ordered rim for ${opening.feature} drifted by ${(worstRimDist * 1000).toFixed(3)} mm (limit ${(tol * 1000).toFixed(3)} mm).`,
      measured: worstRimDist,
      limit: tol,
    });
    return;
  }

  const unique: Set<number> = new Set(matchedPhysical);
  if (matchedPhysical.length < rim.length || unique.size < Math.min(3, rim.length)) {
    findings.push({
      stage,
      kind: "rimOrder",
      side: opening.side,
      feature: opening.feature,
      detail: `Ordered rim for ${opening.feature} collapsed to ${unique.size} distinct physical vertices.`,
      measured: unique.size,
      limit: Math.min(3, rim.length),
    });
    return;
  }

  // Verify strict cyclic angular order around the rim centroid in the (uAxis, vAxis) plane.
  const matchedPts: AutoMovieVector3Tuple[] = matchedPhysical.map((pv) => physicalPositions[pv]!);
  const cyclicOk: boolean = hasMonotonicCyclicOrder(matchedPts, uAxis, vAxis);
  if (!cyclicOk) {
    findings.push({
      stage,
      kind: "rimOrder",
      side: opening.side,
      feature: opening.feature,
      detail: `Ordered rim for ${opening.feature} is permuted or self-crossing around the opening axis.`,
      measured: 1,
      limit: 0,
    });
    return;
  }

  // Verify connected mesh-edge loop walking consecutive matched rim vertices inside the rim band.
  for (let k: number = 0; k < matchedPhysical.length; ++k) {
    const startPv: number = matchedPhysical[k]!;
    const endPv: number = matchedPhysical[(k + 1) % matchedPhysical.length]!;
    const segA: AutoMovieVector3Tuple = rim[k]!;
    const segB: AutoMovieVector3Tuple = rim[(k + 1) % rim.length]!;
    const segLen: number = AutoMovieGeometryMath.hypot(
      segB[0] - segA[0],
      segB[1] - segA[1],
      segB[2] - segA[2],
    );
    const corridor: number = Math.max(2 * tol, 0.3 * segLen);
    if (!connectedWithinSegmentCorridor(startPv, endPv, segA, segB, corridor, physicalPositions, physicalAdjacency)) {
      findings.push({
        stage,
        kind: "rimOrder",
        side: opening.side,
        feature: opening.feature,
        detail: `Ordered rim for ${opening.feature} has no connected mesh edge path along rim segment ${k}->${(k + 1) % rim.length}.`,
        measured: k,
        limit: 0,
      });
      return;
    }
  }
}

function hasMonotonicCyclicOrder(
  points: readonly AutoMovieVector3Tuple[],
  uAxis: AutoMovieVector3Tuple,
  vAxis: AutoMovieVector3Tuple,
): boolean {
  const n: number = points.length;
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  for (let i: number = 0; i < n; ++i) {
    cx += points[i]![0];
    cy += points[i]![1];
    cz += points[i]![2];
  }
  cx /= n;
  cy /= n;
  cz /= n;

  const angles: number[] = new Array<number>(n);
  for (let i: number = 0; i < n; ++i) {
    const dx: number = points[i]![0] - cx;
    const dy: number = points[i]![1] - cy;
    const dz: number = points[i]![2] - cz;
    const pu: number = dx * uAxis[0] + dy * uAxis[1] + dz * uAxis[2];
    const pv: number = dx * vAxis[0] + dy * vAxis[1] + dz * vAxis[2];
    angles[i] = AutoMovieGeometryMath.atan2(pv, pu);
  }

  let positiveTurn: number = 0;
  let negativeTurn: number = 0;
  let totalSigned: number = 0;
  for (let i: number = 0; i < n; ++i) {
    let delta: number = angles[(i + 1) % n]! - angles[i]!;
    while (delta <= -Math.PI) delta += 2 * Math.PI;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    if (Math.abs(delta) <= 1e-6) return false;
    if (delta > 0) ++positiveTurn;
    else ++negativeTurn;
    totalSigned += delta;
  }
  if (positiveTurn > 0 && negativeTurn > 0) return false;
  return Math.abs(Math.abs(totalSigned) - 2 * Math.PI) < 0.25;
}

function connectedWithinSegmentCorridor(
  start: number,
  goal: number,
  segA: AutoMovieVector3Tuple,
  segB: AutoMovieVector3Tuple,
  corridor: number,
  physicalPositions: readonly AutoMovieVector3Tuple[],
  physicalAdjacency: readonly (readonly number[])[],
): boolean {
  if (start === goal) return true;
  const corridor2: number = corridor * corridor;
  const visited: Set<number> = new Set([start]);
  const queue: number[] = [start];
  let head: number = 0;
  while (head < queue.length) {
    const cur: number = queue[head++]!;
    const neighbors: readonly number[] = physicalAdjacency[cur]!;
    for (let i: number = 0; i < neighbors.length; ++i) {
      const nb: number = neighbors[i]!;
      if (nb === goal) return true;
      if (visited.has(nb)) continue;
      if (pointSegmentDistSq(physicalPositions[nb]!, segA, segB) <= corridor2) {
        visited.add(nb);
        queue.push(nb);
      }
    }
  }
  return false;
}

function pointSegmentDistSq(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  const abx: number = b[0] - a[0];
  const aby: number = b[1] - a[1];
  const abz: number = b[2] - a[2];
  const len2: number = abx * abx + aby * aby + abz * abz;
  const tRaw: number = len2 > 1e-18
    ? ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / len2
    : 0;
  const t: number = tRaw < 0 ? 0 : tRaw > 1 ? 1 : tRaw;
  const dx: number = p[0] - (a[0] + t * abx);
  const dy: number = p[1] - (a[1] + t * aby);
  const dz: number = p[2] - (a[2] + t * abz);
  return dx * dx + dy * dy + dz * dz;
}

function orthonormalBasis(
  ax: number,
  ay: number,
  az: number,
): readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const ref: AutoMovieVector3Tuple = Math.abs(ay) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const ux: number = ay * ref[2] - az * ref[1];
  const uy: number = az * ref[0] - ax * ref[2];
  const uz: number = ax * ref[1] - ay * ref[0];
  const uLen: number = AutoMovieGeometryMath.hypot(ux, uy, uz);
  const u: AutoMovieVector3Tuple = [ux / uLen, uy / uLen, uz / uLen];
  const v: AutoMovieVector3Tuple = [
    ay * u[2] - az * u[1],
    az * u[0] - ax * u[2],
    ax * u[1] - ay * u[0],
  ];
  return [u, v];
}

function rayHitsTriangle(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  positions: ArrayLike<number>,
  i0: number,
  i1: number,
  i2: number,
): { readonly t: number; readonly normalDotAxis: number } | null {
  const v0x: number = positions[3 * i0]!;
  const v0y: number = positions[3 * i0 + 1]!;
  const v0z: number = positions[3 * i0 + 2]!;
  const e1x: number = positions[3 * i1]! - v0x;
  const e1y: number = positions[3 * i1 + 1]! - v0y;
  const e1z: number = positions[3 * i1 + 2]! - v0z;
  const e2x: number = positions[3 * i2]! - v0x;
  const e2y: number = positions[3 * i2 + 1]! - v0y;
  const e2z: number = positions[3 * i2 + 2]! - v0z;
  const hx: number = dy * e2z - dz * e2y;
  const hy: number = dz * e2x - dx * e2z;
  const hz: number = dx * e2y - dy * e2x;
  const det: number = e1x * hx + e1y * hy + e1z * hz;
  if (Math.abs(det) <= 1e-14) return null;
  const invDet: number = 1 / det;
  const sx: number = ox - v0x;
  const sy: number = oy - v0y;
  const sz: number = oz - v0z;
  const u: number = invDet * (sx * hx + sy * hy + sz * hz);
  if (u < -1e-7 || u > 1 + 1e-7) return null;
  const qx: number = sy * e1z - sz * e1y;
  const qy: number = sz * e1x - sx * e1z;
  const qz: number = sx * e1y - sy * e1x;
  const v: number = invDet * (dx * qx + dy * qy + dz * qz);
  if (v < -1e-7 || u + v > 1 + 1e-7) return null;
  const t: number = invDet * (e2x * qx + e2y * qy + e2z * qz);
  if (t <= 1e-9) return null;
  const nx: number = e1y * e2z - e1z * e2y;
  const ny: number = e1z * e2x - e1x * e2z;
  const nz: number = e1x * e2y - e1y * e2x;
  const nLen: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
  const normalDotAxis: number = nLen > 1e-14 ? (nx * dx + ny * dy + nz * dz) / nLen : 0;
  return { t, normalDotAxis };
}
