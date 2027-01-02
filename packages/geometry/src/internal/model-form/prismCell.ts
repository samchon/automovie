import type {
  IAutoMovieCompiledModel,
  IAutoMovieMeshTarget,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { installPhysicalHullTables } from "../convex-hull/physical-hull/installPhysicalHullTables";
import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import { weldDistance } from "../mesh-topology/weldDistance";
import { identity } from "../rigid-transforms/transform/identity";
import { quaternionFromBasis } from "../rotation/rotationOperations";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";

/**
 * Closed-form convex prism extruded along `z ∈ [zCenter - depth / 2, zCenter + depth / 2]`
 * from a counter-clockwise convex planar loop, or `null` when it spans no volume.
 *
 * Strips duplicate and collinear boundary vertices before building the `2 + k`
 * hull faces, flat-shaded display mesh, and analytical extruded 2D mass
 * properties directly without running QuickHull.
 */
export function prismCell(
  loop: readonly IAutoMovieVector2[],
  depth: number,
  zCenter: number = 0,
  moments: boolean = true,
): IModelForm | null {
  if (
    loop.length < 3 ||
    depth <= 0 || depth === Infinity
  )
    return null;
  const halfZ: number = depth / 2;
  const zMin: number = zCenter - halfZ;
  const zMax: number = zCenter + halfZ;
  // The end planes may overflow even with a representable depth.
  if (zMin === -Infinity || zMax === Infinity || zMin >= zMax) return null;
  let reach: number = Math.max(Math.abs(zMin), Math.abs(zMax));
  for (let i: number = 0; i < loop.length; ++i) {
    const p: IAutoMovieVector2 = loop[i]!;
    reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
  }
  const tolerance: number = weldDistance(reach);
  if (depth <= tolerance) return null;

  // Remove consecutive duplicate points within tolerance.
  const clean: IAutoMovieVector2[] = [];
  for (let i: number = 0; i < loop.length; ++i) {
    const p: IAutoMovieVector2 = loop[i]!;
    if (clean.length > 0) {
      const prev: IAutoMovieVector2 = clean[clean.length - 1]!;
      if (hypotBinary64(p.x - prev.x, p.y - prev.y) <= tolerance) continue;
    }
    clean.push(p);
  }
  while (clean.length > 1) {
    const first: IAutoMovieVector2 = clean[0]!;
    const last: IAutoMovieVector2 = clean[clean.length - 1]!;
    if (hypotBinary64(first.x - last.x, first.y - last.y) <= tolerance)
      clean.pop();
    else break;
  }
  if (clean.length < 3) return null;

  // Strip collinear vertices in O(N) using a circular doubly-linked index ring
  // with a re-check worklist (avoiding O(N^2) Array.splice shifts); fall back
  // to general 3D convex hull if an unexpected reflex corner appears.
  const m: number = clean.length;
  const prevIdx: Int32Array = new Int32Array(m);
  const nextIdx: Int32Array = new Int32Array(m);
  const alive: Uint8Array = new Uint8Array(m);
  const inQueue: Uint8Array = new Uint8Array(m);
  const queue: number[] = new Array<number>(m);
  for (let i: number = 0; i < m; ++i) {
    prevIdx[i] = i === 0 ? m - 1 : i - 1;
    nextIdx[i] = i + 1 < m ? i + 1 : 0;
    alive[i] = 1;
    inQueue[i] = 1;
    queue[i] = i;
  }
  let remaining: number = m;
  let head: number = 0;
  while (head < queue.length && remaining >= 3) {
    const i: number = queue[head++]!;
    inQueue[i] = 0;
    if (alive[i] === 0) continue;
    const pIdx: number = prevIdx[i]!;
    const nIdx: number = nextIdx[i]!;
    const prev: IAutoMovieVector2 = clean[pIdx]!;
    const curr: IAutoMovieVector2 = clean[i]!;
    const next: IAutoMovieVector2 = clean[nIdx]!;
    const dx: number = next.x - prev.x;
    const dy: number = next.y - prev.y;
    const span: number = hypotBinary64(dx, dy);
    if (span <= tolerance) {
      alive[i] = 0;
      --remaining;
      nextIdx[pIdx] = nIdx;
      prevIdx[nIdx] = pIdx;
      if (inQueue[pIdx] === 0) {
        inQueue[pIdx] = 1;
        queue.push(pIdx);
      }
      if (inQueue[nIdx] === 0) {
        inQueue[nIdx] = 1;
        queue.push(nIdx);
      }
      continue;
    }
    const ux: number = dx / span;
    const uy: number = dy / span;
    // Signed distance from `curr` to line `prev -> next` in metres; dividing
    // by `span` first avoids binary64 overflow on large coordinates.
    const dist: number = (curr.x - prev.x) * uy - (curr.y - prev.y) * ux;
    if (dist < -tolerance) {
      const fallback: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
        loop.length * 2,
      );
      for (let j: number = 0; j < loop.length; ++j) {
        const p: IAutoMovieVector2 = loop[j]!;
        fallback[j] = { x: p.x, y: p.y, z: zMin };
        fallback[loop.length + j] = { x: p.x, y: p.y, z: zMax };
      }
      return convexCell(fallback, moments);
    }
    if (dist <= tolerance) {
      alive[i] = 0;
      --remaining;
      nextIdx[pIdx] = nIdx;
      prevIdx[nIdx] = pIdx;
      if (inQueue[pIdx] === 0) {
        inQueue[pIdx] = 1;
        queue.push(pIdx);
      }
      if (inQueue[nIdx] === 0) {
        inQueue[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }
  if (remaining < 3) return null;
  const kept: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(remaining);
  let outIdx: number = 0;
  for (let i: number = 0; i < m; ++i) {
    if (alive[i] === 1) kept[outIdx++] = clean[i]!;
  }
  const k: number = kept.length;
  if (k < 3) return null;

  // Build shared 3D vertex objects and mean centre.
  const back: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(k);
  const front: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(k);
  const vertices: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(2 * k);
  let cx: number = 0;
  let cy: number = 0;
  const share: number = 1 / k;
  for (let i: number = 0; i < k; ++i) {
    const p: IAutoMovieVector2 = kept[i]!;
    const b: IAutoMovieVector3 = { x: p.x, y: p.y, z: zMin };
    const f: IAutoMovieVector3 = { x: p.x, y: p.y, z: zMax };
    back[i] = b;
    front[i] = f;
    vertices[i] = b;
    vertices[k + i] = f;
    cx += p.x * share;
    cy += p.y * share;
  }
  const centre: IAutoMovieVector3 = { x: cx, y: cy, z: zCenter };

  // Build `2 + k` outward-facing CCW hull faces.
  const faces: IAutoMoviePhysicalHullFaces.IFace[] =
    new Array<IAutoMoviePhysicalHullFaces.IFace>(k + 2);
  const backLoop: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(k);
  for (let i: number = 0; i < k; ++i) backLoop[i] = back[k - 1 - i]!;
  faces[0] = { normal: { x: 0, y: 0, z: -1 }, offset: -zMin, loop: backLoop };
  faces[1] =
    { normal: { x: 0, y: 0, z: 1 }, offset: zMax, loop: front.slice() };
  let hullDepth: number = halfZ;
  let hullRadius: number = 0;
  for (let i: number = 0; i < k; ++i) {
    const next: number = i + 1 < k ? i + 1 : 0;
    const p0: IAutoMovieVector2 = kept[i]!;
    const p1: IAutoMovieVector2 = kept[next]!;
    const ex: number = p1.x - p0.x;
    const ey: number = p1.y - p0.y;
    const len: number = hypotBinary64(ex, ey);
    if (len <= tolerance) return null;
    const nx: number = ey / len;
    const ny: number = -ex / len;
    const offset: number = nx * p0.x + ny * p0.y;
    const d: number = offset - (nx * cx + ny * cy);
    if (d < hullDepth) hullDepth = d;
    const r: number = hypotBinary64(p0.x - cx, p0.y - cy, halfZ);
    if (r > hullRadius) hullRadius = r;
    faces[2 + i] = {
      normal: { x: nx, y: ny, z: 0 },
      offset,
      loop: [back[i]!, back[next]!, front[next]!, front[i]!],
    };
  }
  if (hullDepth <= 0) return null;

  const frame: IAutoMovieTransform = identity();
  let volume: number = 0;
  let centroid: IAutoMovieVector3 = frame.translation;
  let unit: IAutoMovieVector3 = frame.translation;
  let inertiaRotation: IAutoMovieQuaternion = frame.rotation;
  if (moments) {
    // Scale-invariant analytical 2D polygon area, centroid and second moments
    // about `(cx, cy)` so fourth-order sums never overflow on large valid prisms.
    let scaleXY: number = 0;
    for (let i: number = 0; i < k; ++i) {
      const p: IAutoMovieVector2 = kept[i]!;
      scaleXY = Math.max(scaleXY, Math.abs(p.x - cx), Math.abs(p.y - cy));
    }
    // Detect overflow of the computed section measure.
    if (scaleXY <= 0 || scaleXY === Infinity) return null;
    const invScaleXY: number = 1 / scaleXY;

    let area2: number = 0;
    let mx: number = 0;
    let my: number = 0;
    let ixx: number = 0;
    let iyy: number = 0;
    let ixy: number = 0;
    for (let i: number = 0; i < k; ++i) {
      const next: number = i + 1 < k ? i + 1 : 0;
      const x0: number = (kept[i]!.x - cx) * invScaleXY;
      const y0: number = (kept[i]!.y - cy) * invScaleXY;
      const x1: number = (kept[next]!.x - cx) * invScaleXY;
      const y1: number = (kept[next]!.y - cy) * invScaleXY;
      const c: number = x0 * y1 - x1 * y0;
      area2 += c;
      mx += c * (x0 + x1);
      my += c * (y0 + y1);
      ixx += c * (x0 * x0 + x0 * x1 + x1 * x1);
      iyy += c * (y0 * y0 + y0 * y1 + y1 * y1);
      ixy += c * (2 * x0 * y0 + x0 * y1 + x1 * y0 + 2 * x1 * y1);
    }
    // Detect overflow of the computed section measure.
    if (area2 <= 0 || area2 === Infinity) return null;
    volume = 0.5 * area2 * scaleXY * (depth * scaleXY);
    // Detect overflow of the computed section measure.
    if (volume <= 0 || volume === Infinity) return null;

    const oxNorm: number = mx / (3 * area2);
    const oyNorm: number = my / (3 * area2);
    const ox: number = oxNorm * scaleXY;
    const oy: number = oyNorm * scaleXY;
    const c00Norm: number = ixx / (6 * area2) - oxNorm * oxNorm;
    const c11Norm: number = iyy / (6 * area2) - oyNorm * oyNorm;
    const c01Norm: number = ixy / (12 * area2) - oxNorm * oyNorm;

    // Normalize the 3x3 inertia tensor by `max(scaleXY, depth)^2` before solving
    // principal axes so eigenvalues and rotation stay scale-invariant.
    const inertiaScale: number = Math.max(scaleXY, depth);
    const rXY: number = scaleXY / inertiaScale;
    const rXY2: number = rXY * rXY;
    const rZ: number = depth / inertiaScale;
    const c00: number = c00Norm * rXY2;
    const c11: number = c11Norm * rXY2;
    const c01: number = c01Norm * rXY2;
    const c22: number = (rZ * rZ) / 12;

    // Block-diagonal inertia tensor per unit mass (scaled by `1 / inertiaScale^2`).
    const a: number = c11 + c22;
    const b: number = c00 + c22;
    const off: number = -c01;
    const cz: number = c00 + c11;
    let m0: number = a;
    let m1: number = b;
    const m2: number = cz;
    let e0x: number = 1;
    let e0y: number = 0;
    let e1x: number = 0;
    let e1y: number = 1;
    if (Math.abs(off) > Number.EPSILON * Math.max(Math.abs(a), Math.abs(b))) {
      const angle: number = 0.5 * atan2Binary64(2 * off, b - a);
      const c: number = cosBinary64(angle);
      const s: number = sinBinary64(angle);
      const cc: number = c * c;
      const ss: number = s * s;
      const coupled: number = 2 * s * c * off;
      m0 = cc * a - coupled + ss * b;
      m1 = ss * a + coupled + cc * b;
      e0x = c;
      e0y = -s;
      e1x = s;
      e1y = c;
    }
    const u0: number = m0 * inertiaScale * inertiaScale;
    const u1: number = m1 * inertiaScale * inertiaScale;
    const u2: number = m2 * inertiaScale * inertiaScale;
    if (
      Math.min(u0, u1, u2) <= 0 ||
      Math.max(u0, u1, u2) === Infinity
    )
      return null;

    // Sort principal moments ascending with right-handed basis (matching `physicalPrincipalAxes`).
    const principalMoments: [number, number, number] = [u0, u1, u2];
    const axes: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
      { x: e0x, y: e0y, z: 0 },
      { x: e1x, y: e1y, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    if (principalMoments[0] > principalMoments[1]) {
      const tm: number = principalMoments[0];
      principalMoments[0] = principalMoments[1];
      principalMoments[1] = tm;
      const ta: IAutoMovieVector3 = axes[0];
      axes[0] = axes[1];
      axes[1] = ta;
    }
    if (principalMoments[1] > principalMoments[2]) {
      const tm: number = principalMoments[1];
      principalMoments[1] = principalMoments[2];
      principalMoments[2] = tm;
      const ta: IAutoMovieVector3 = axes[1];
      axes[1] = axes[2];
      axes[2] = ta;
    }
    if (principalMoments[0] > principalMoments[1]) {
      const tm: number = principalMoments[0];
      principalMoments[0] = principalMoments[1];
      principalMoments[1] = tm;
      const ta: IAutoMovieVector3 = axes[0];
      axes[0] = axes[1];
      axes[1] = ta;
    }
    const first: IAutoMovieVector3 = axes[0];
    const second: IAutoMovieVector3 = axes[1];
    let third: IAutoMovieVector3 = axes[2];
    const handedness: number =
      (first.y * second.z - first.z * second.y) * third.x +
      (first.z * second.x - first.x * second.z) * third.y +
      (first.x * second.y - first.y * second.x) * third.z;
    if (handedness < 0) third = { x: -third.x, y: -third.y, z: -third.z };

    unit = {
      x: principalMoments[0],
      y: principalMoments[1],
      z: principalMoments[2],
    };
    inertiaRotation = quaternionFromBasis(
      first,
      second,
      third,
    );
    centroid = { x: cx + ox, y: cy + oy, z: zCenter };
  }

  const hull: IAutoMoviePhysicalHullFaces.IHull = {
    faces,
    vertices,
    centre,
    radius: hullRadius,
    depth: hullDepth,
    buried: 0,
    tolerance,
  };
  installPhysicalHullTables(hull);

  const target: IAutoMovieMeshTarget = emptyMeshTarget();
  for (let f: number = 0; f < faces.length; ++f) {
    const face: IAutoMoviePhysicalHullFaces.IFace = faces[f]!;
    const faceLoop: readonly IAutoMovieVector3[] = face.loop;
    const normal: IAutoMovieVector3 = face.normal;
    const nx: number = normal.x;
    const ny: number = normal.y;
    const nz: number = normal.z;
    const anx: number = Math.abs(nx);
    const any: number = Math.abs(ny);
    const anz: number = Math.abs(nz);
    const major: number = Math.max(anx, any, anz);
    const u: "x" | "z" = major === anx ? "z" : "x";
    const v: "y" | "z" = major === any ? "z" : "y";
    const p0: IAutoMovieVector3 = faceLoop[0]!;
    const u0: number = p0[u];
    const v0: number = p0[v];
    for (let i: number = 2; i < faceLoop.length; ++i) {
      const p1: IAutoMovieVector3 = faceLoop[i - 1]!;
      const p2: IAutoMovieVector3 = faceLoop[i]!;
      const base: number = target.positions.length / 3;
      target.positions.push(
        p0.x,
        p0.y,
        p0.z,
        p1.x,
        p1.y,
        p1.z,
        p2.x,
        p2.y,
        p2.z,
      );
      target.normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      target.uvs.push(u0, v0, p1[u], p1[v], p2[u], p2[v]);
      target.indices.push(base, base + 1, base + 2);
    }
  }

  const cell: IAutoMovieCompiledModel.ICell = {
    points: hull.vertices,
    hull,
    volume,
    centroid,
    unit,
    inertiaRotation,
    geometry: { type: "mesh", mesh: { ...target, skin: null } },
  };
  return {
    sections: [
      { centre: { x: cx, y: cy, z: zMin }, points: back },
      { centre: { x: cx, y: cy, z: zMax }, points: front },
    ],
    geometry: cell.geometry,
    frame,
    cell,
    volume: cell.volume,
    centroid: cell.centroid,
    unit: cell.unit,
    inertiaRotation: cell.inertiaRotation,
    solid: {
      id: "",
      material: "",
      kind: "hull",
      points: hull.vertices,
      hull,
      transform: { position: frame.translation, rotation: frame.rotation },
    },
  };
}
