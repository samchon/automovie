import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import type { AutoMovieGeometryPhysicsPairDistanceTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsPairDistanceTypes";
import type { AutoMovieGeometryPhysics } from "../../../physics/dynamics/AutoMovieGeometryPhysics";
import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import type { IHullSegmentSimplex } from "../../convex-hull/physical-hull/hullSegment/IHullSegmentSimplex";
import type { IHullSegmentVertex } from "../../convex-hull/physical-hull/hullSegment/IHullSegmentVertex";
import type { IHullSegmentWorkspace } from "../../convex-hull/physical-hull/hullSegment/IHullSegmentWorkspace";
import { combineHullSegmentSimplex } from "../../convex-hull/physical-hull/hullSegment/combineHullSegmentSimplex";
import { createHullSegmentWorkspace } from "../../convex-hull/physical-hull/hullSegment/createHullSegmentWorkspace";
import { isolateHullSegmentVertex } from "../../convex-hull/physical-hull/hullSegment/isolateHullSegmentVertex";
import { reduceHullSegmentSimplex } from "../../convex-hull/physical-hull/hullSegment/reduceHullSegmentSimplex";
import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { weldDistance } from "../../mesh-topology/weldDistance";
import { writeRotationMatrix } from "../../rotation/writeRotationMatrix";
import { segmentShare } from "../../segment-geometry/segmentShare";
import type { IPhysicalShapeFrame } from "../frame/IPhysicalShapeFrame";
import { preparePhysicalShapeFrame } from "../frame/preparePhysicalShapeFrame";
import { preparePhysicalShapeDistanceFromFrame } from "../query/preparePhysicalShapeDistanceFromFrame";
import { CONVEX_CORE_REACH } from "./CONVEX_CORE_REACH";
import type { IConvexCore } from "./IConvexCore";
import { physicalBoxEdges } from "./physicalBoxEdges";
import { prepareConvexCore } from "./prepareConvexCore";
import { readConvexCoreVertex } from "./readConvexCoreVertex";
import { readPhysicalBoxCorner } from "./readPhysicalBoxCorner";
import { readPhysicalShapeWires } from "./readPhysicalShapeWires";

/** The matrix that is read last. Every reader takes its numbers out before anything else is written. */
const MATRIX: Float64Array = new Float64Array(9);

/**
 * Prepare the signed distance of two placed shapes.
 *
 * Precomputes each shape's rotation-invariant bounding sphere and convex core
 * once at preparation. At query time:
 * 1. An O(1) world-space bounding-sphere check prunes pairs already farther
 *    than `best` with zero allocations.
 * 2. Separated convex cores are solved in one direct convex-vs-convex GJK
 *    distance query with separating-axis early exit (JoltPhysics
 *    `GJKClosestPoint.h`, 7f019b736a, MIT), replacing O(E_A + E_B) per-edge
 *    segment-vs-solid loops and per-edge closure allocations.
 * 3. Overlapping convex cores fall back to the exact signed wire-vs-solid
 *    reader with inline scalar transforms and segment-point distance.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the closest points
 * of two convex cores
 */
export function preparePhysicalShapePairDistance(
  shapeA: IAutoMoviePhysicalShape,
  shapeB: IAutoMoviePhysicalShape,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  best?: number,
) => number {
  const solidA: IAutoMoviePhysicalShape = bind(shapeA);
  const solidB: IAutoMoviePhysicalShape = bind(shapeB);
  const a: IShapeDistance = prepareShapeDistance(solidA);
  const b: IShapeDistance = prepareShapeDistance(solidB);
  if (a.core.kind === "sphere" && b.core.kind === "sphere") {
    const radii: number = a.coreRadius + b.coreRadius;
    return (poseA, poseB, best = Infinity) => {
      const frameA: IPhysicalShapeFrame = a.frame(poseA);
      const frameB: IPhysicalShapeFrame = b.frame(poseB);
      const dx: number = frameA.centre.x - frameB.centre.x;
      const dy: number = frameA.centre.y - frameB.centre.y;
      const dz: number = frameA.centre.z - frameB.centre.z;
      const distance: number = hypotBinary64(dx, dy, dz) - radii;
      return distance < best ? distance : best;
    };
  }
  // Instance-owned GJK workspace reused across sequential distance queries on
  // this prepared pair; re-entrant calls allocate fresh. Zero module globals.
  let instanceGjkWork: IHullSegmentWorkspace | undefined =
    createHullSegmentWorkspace();
  // Each support writes and reads this within one call, so that nested queries share it.
  const vertices: Float64Array = new Float64Array(6);
  return (poseA, poseB, best = Infinity) => {
    const borrowed: IHullSegmentWorkspace | undefined = instanceGjkWork;
    instanceGjkWork = undefined;
    const work: IHullSegmentWorkspace = borrowed ??
      createHullSegmentWorkspace();
    try {
      return readShapePairDistance(a, b, poseA, poseB, best, work, vertices);
    } finally {
      if (borrowed !== undefined) instanceGjkWork = borrowed;
    }
  };
}

/**
 * Build a hull shape's hull once, so both wire passes share it.
 *
 * As in `GodotConvexPolygonShape3D::_setup`, one built hull supplies the
 * fixed support data.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the hull built once
 */
function bind(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
  if (shape.kind !== "hull" || shape.hull !== undefined) return shape;
  const prepared: IAutoMoviePhysicalShapeHull = {
    kind: "hull",
    id: shape.id,
    material: shape.material,
    transform: shape.transform,
    points: shape.points,
  };
  prepared.hull = readPhysicalShapeHull(prepared);
  return prepared;
}

/** Prepare a shape's fixed geometry, bounding sphere, convex core and solid reader. */
function prepareShapeDistance(shape: IAutoMoviePhysicalShape): IShapeDistance {
  const frame: IShapeDistance["frame"] = preparePhysicalShapeFrame(shape);
  let wires: IShapeDistance["wires"];
  const core: IConvexCore = prepareConvexCore(shape);
  let coreRadius: number = 0;
  let boundCenterX: number = 0;
  let boundCenterY: number = 0;
  let boundCenterZ: number = 0;
  let hasBoundOffset: boolean = false;
  let boundRadius: number = 0;

  if (shape.kind === "sphere") {
    wires = readPhysicalShapeWires(shape);
    coreRadius = shape.radius;
    boundRadius = shape.radius;
  } else if (shape.kind === "capsule") {
    wires = readPhysicalShapeWires(shape);
    coreRadius = shape.radius;
    boundRadius = shape.halfLength + shape.radius;
  } else if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    const hx: number = half.x;
    const hy: number = half.y;
    const hz: number = half.z;
    const snapshot: IAutoMovieVector3 = { x: hx, y: hy, z: hz };
    wires = {
      corners: Array.from(
        { length: 8 },
        (_: unknown, corner: number): IAutoMovieVector3 =>
          readPhysicalBoxCorner(snapshot, corner),
      ),
      radius: 0,
    };
    boundRadius = hypotBinary64(hx, hy, hz);
  } else {
    const hull: IAutoMoviePhysicalHullFaces.IHull = readPhysicalShapeHull(
      shape,
    );
    wires = readPhysicalShapeWires(shape);
    boundCenterX = hull.centre.x;
    boundCenterY = hull.centre.y;
    boundCenterZ = hull.centre.z;
    hasBoundOffset =
      boundCenterX !== 0 || boundCenterY !== 0 || boundCenterZ !== 0;
    boundRadius = hull.radius;
  }

  return {
    frame,
    wires,
    distance: preparePhysicalShapeDistanceFromFrame(shape),
    core,
    coreRadius,
    boundCenterX,
    boundCenterY,
    boundCenterZ,
    hasBoundOffset,
    boundRadius,
    // The place of a round shape within its frame counts with its size.
    tolerance: weldDistance(
      Math.abs(boundCenterX) + Math.abs(boundCenterY) + Math.abs(boundCenterZ) + boundRadius,
    ),
  };
}

/**
 * Read a placed pair's distance, carrying one minimum through both sides.
 *
 * FCL's dynamic AABB tree likewise passes `min_dist` through
 * `distanceRecurse` (df2702ca5e703dec, BSD-3-Clause,
 * `include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h`). The signed
 * wire bound still applies after a pair penetrates.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): one least
 * distance passed through the recursion
 */
function readShapePairDistance(
  a: IShapeDistance,
  b: IShapeDistance,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  best: number,
  work: IHullSegmentWorkspace,
  vertices: Float64Array,
): number {
  const frameA: IPhysicalShapeFrame = a.frame(poseA);
  const frameB: IPhysicalShapeFrame = b.frame(poseB);

  // World-space bounding-sphere centers (exact O(1) rotation-invariant bound).
  let cAx: number = frameA.centre.x;
  let cAy: number = frameA.centre.y;
  let cAz: number = frameA.centre.z;
  if (a.hasBoundOffset) {
    const q: IAutoMovieQuaternion = frameA.rotation;
    const vx: number = a.boundCenterX;
    const vy: number = a.boundCenterY;
    const vz: number = a.boundCenterZ;
    const tx: number = 2 * (q.y * vz - q.z * vy);
    const ty: number = 2 * (q.z * vx - q.x * vz);
    const tz: number = 2 * (q.x * vy - q.y * vx);
    cAx += vx + q.w * tx + (q.y * tz - q.z * ty);
    cAy += vy + q.w * ty + (q.z * tx - q.x * tz);
    cAz += vz + q.w * tz + (q.x * ty - q.y * tx);
  }
  let cBx: number = frameB.centre.x;
  let cBy: number = frameB.centre.y;
  let cBz: number = frameB.centre.z;
  if (b.hasBoundOffset) {
    const q: IAutoMovieQuaternion = frameB.rotation;
    const vx: number = b.boundCenterX;
    const vy: number = b.boundCenterY;
    const vz: number = b.boundCenterZ;
    const tx: number = 2 * (q.y * vz - q.z * vy);
    const ty: number = 2 * (q.z * vx - q.x * vz);
    const tz: number = 2 * (q.x * vy - q.y * vx);
    cBx += vx + q.w * tx + (q.y * tz - q.z * ty);
    cBy += vy + q.w * ty + (q.z * tx - q.x * tz);
    cBz += vz + q.w * tz + (q.x * ty - q.y * tx);
  }
  const sphereBound: number = best + a.boundRadius + b.boundRadius;
  const searchable: boolean = a.core.gjkReady && b.core.gjkReady;
  if (searchable && sphereBound > 0) {
    const dx: number = cAx - cBx;
    const dy: number = cAy - cBy;
    const dz: number = cAz - cBz;
    const sq: number = dx * dx + dy * dy + dz * dz;
    const sb2: number = sphereBound * sphereBound;
    if (sq >= sb2 && sb2 >= MINIMUM_NORMAL_BINARY64 && sb2 <= Number.MAX_VALUE)
      return best;
  }

  // One direct convex-vs-convex GJK distance solve for separated cores.
  if (searchable) {
    const gjk: number | null = solveConvexPairGjk(
      a,
      b,
      frameA,
      frameB,
      best,
      work,
      vertices,
    );
    if (gjk !== null) return gjk < best ? gjk : best;
  }

  // Exact signed wire-vs-solid fallback for penetrating or degenerate cores.
  const first: number = readSide(a, b, frameA, frameB, cBx, cBy, cBz, best);
  return readSide(b, a, frameB, frameA, cAx, cAy, cAz, first);
}

/**
 * Direct GJK closest-point distance between two convex cores in A's local frame
 * (JoltPhysics `GJKClosestPoint.h`, 7f019b736a, MIT).
 *
 * Returns the exact signed distance (`||v|| - (rA + rB)`), `best` on early
 * separating-axis pruning, or `null` when the convex cores touch/penetrate so
 * the caller falls back to exact signed wire-vs-solid depth.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the closest points
 * of two convex cores
 */
function solveConvexPairGjk(
  a: IShapeDistance,
  b: IShapeDistance,
  frameA: IPhysicalShapeFrame,
  frameB: IPhysicalShapeFrame,
  best: number,
  work: IHullSegmentWorkspace,
  vertices: Float64Array,
): number | null {
  // Inverse of A's rotation (unit conjugate).
  const aq: IAutoMovieQuaternion = frameA.rotation;
  const bq: IAutoMovieQuaternion = frameB.rotation;
  const iax: number = -aq.x;
  const iay: number = -aq.y;
  const iaz: number = -aq.z;
  const iaw: number = aq.w;

  // Relative rotation qRel = inv(qA) * qB -> 3x3 matrix R.
  const rx: number = iaw * bq.x + iax * bq.w + iay * bq.z - iaz * bq.y;
  const ry: number = iaw * bq.y - iax * bq.z + iay * bq.w + iaz * bq.x;
  const rz: number = iaw * bq.z + iax * bq.y - iay * bq.x + iaz * bq.w;
  const rw: number = iaw * bq.w - iax * bq.x - iay * bq.y - iaz * bq.z;
  writeRotationMatrix(MATRIX, rx, ry, rz, rw);
  const r00: number = MATRIX[0]!;
  const r01: number = MATRIX[1]!;
  const r02: number = MATRIX[2]!;
  const r10: number = MATRIX[3]!;
  const r11: number = MATRIX[4]!;
  const r12: number = MATRIX[5]!;
  const r20: number = MATRIX[6]!;
  const r21: number = MATRIX[7]!;
  const r22: number = MATRIX[8]!;

  // Relative translation tRel = rotate(inv(qA), centreB - centreA).
  const dcx: number = frameB.centre.x - frameA.centre.x;
  const dcy: number = frameB.centre.y - frameA.centre.y;
  const dcz: number = frameB.centre.z - frameA.centre.z;
  // Guard before rotation multiplication so wide separations cannot overflow binary64.
  if (
    Math.abs(dcx) >= CONVEX_CORE_REACH ||
    Math.abs(dcy) >= CONVEX_CORE_REACH ||
    Math.abs(dcz) >= CONVEX_CORE_REACH
  )
    return null;
  const ttx: number = 2 * (iay * dcz - iaz * dcy);
  const tty: number = 2 * (iaz * dcx - iax * dcz);
  const ttz: number = 2 * (iax * dcy - iay * dcx);
  const tx: number = dcx + iaw * ttx + (iay * ttz - iaz * tty);
  const ty: number = dcy + iaw * tty + (iaz * ttx - iax * ttz);
  const tz: number = dcz + iaw * ttz + (iax * tty - iay * ttx);

  if (
    Math.abs(tx) >= CONVEX_CORE_REACH ||
    Math.abs(ty) >= CONVEX_CORE_REACH ||
    Math.abs(tz) >= CONVEX_CORE_REACH
  )
    return null;

  const coreA: IConvexCore = a.core;
  const coreB: IConvexCore = b.core;
  const radiusSum: number = a.coreRadius + b.coreRadius;
  // The way between the frames rounds with the shapes.
  const tol: number = a.tolerance + b.tolerance +
    weldDistance(Math.abs(tx) + Math.abs(ty) + Math.abs(tz));
  const tolSq: number = tol * tol;

  const supports: readonly IHullSegmentVertex[] = work.supports;

    // Support of Minkowski difference (CoreA - CoreB) in A's local frame.
  function support(
      dx: number,
      dy: number,
      dz: number,
      out: IHullSegmentVertex,
    ): void {
    const idA: number = readConvexCoreVertex(coreA, dx, dy, dz, vertices, 0);
    // Direction -d in B's local frame: R^T * (-d).
    const idB: number = readConvexCoreVertex(
      coreB,
      -(r00 * dx + r10 * dy + r20 * dz),
      -(r01 * dx + r11 * dy + r21 * dz),
      -(r02 * dx + r12 * dy + r22 * dz),
      vertices,
      3,
    );
    const bx: number = vertices[3]!;
    const by: number = vertices[4]!;
    const bz: number = vertices[5]!;
    const bAx: number = r00 * bx + r01 * by + r02 * bz + tx;
    const bAy: number = r10 * bx + r11 * by + r12 * bz + ty;
    const bAz: number = r20 * bx + r21 * by + r22 * bz + tz;
    out.vertex = idA;
    out.end = idB;
    out.w.x = vertices[0]! - bAx;
    out.w.y = vertices[1]! - bAy;
    out.w.z = vertices[2]! - bAz;
  }

  const first: IHullSegmentVertex = supports[0]!;
  const initX: number = tx !== 0 || ty !== 0 || tz !== 0 ? -tx : 1;
  const initY: number = tx !== 0 || ty !== 0 || tz !== 0 ? -ty : 0;
  const initZ: number = tx !== 0 || ty !== 0 || tz !== 0 ? -tz : 0;
  support(initX, initY, initZ, first);
  let simplex: IHullSegmentSimplex = work.first;
  let reduced: IHullSegmentSimplex = work.second;
  isolateHullSegmentVertex(simplex, first);
  let used: number = 1;
  let v: IAutoMovieVector3 = first.w;

  for (let step: number = 0; step < 64; ++step) {
    const vx: number = v.x;
    const vy: number = v.y;
    const vz: number = v.z;
    const vv: number = vx * vx + vy * vy + vz * vz;
    if (vv <= tolSq) return null;

    let free: number = 0;
    while ((used & (1 << free)) !== 0) ++free;
    const next: IHullSegmentVertex = supports[free]!;
    support(-vx, -vy, -vz, next);

    const vDotW: number =
        vx * next.w.x + vy * next.w.y + vz * next.w.z;
    const vLen: number = Math.sqrt(vv);

      // Separating-axis lower bound: true core distance >= (v . w) / ||v||.
    if (vDotW > 0 && vDotW / vLen - radiusSum >= best) return best;
    if (vv - vDotW <= tol * vLen) return vLen - radiusSum;

    let duplicate: boolean = false;
    for (let i: number = 0; i < simplex.size; ++i) {
      const prior: IHullSegmentVertex = simplex.vertices[i]!;
      if (prior.vertex === next.vertex && prior.end === next.end) {
        duplicate = true;
        break;
      }
    }
    if (duplicate) return vDotW > 0 ? vLen - radiusSum : null;

    simplex.vertices[simplex.size++] = next;
    if (!reduceHullSegmentSimplex(simplex, reduced, work)) return null;
    const u: IAutoMovieVector3 = combineHullSegmentSimplex(reduced, work.ray);
    const uu: number = u.x * u.x + u.y * u.y + u.z * u.z;
    if (uu >= vv) return vDotW > 0 ? vLen - radiusSum : null;

    const previous: IHullSegmentSimplex = simplex;
    simplex = reduced;
    reduced = previous;
    v = u;
    used = 0;
    for (let i: number = 0; i < simplex.size; ++i)
        used |= 1 << simplex.vertices[i]!.slot;
  }
  return null;
}

/** Read one shape's wires against the other shape, in their original order. */
function readSide(
  own: IShapeDistance,
  other: IShapeDistance,
  { centre, rotation }: IPhysicalShapeFrame,
  otherFrame: IPhysicalShapeFrame,
  mx: number,
  my: number,
  mz: number,
  found: number,
): number {
  const { wires }: IShapeDistance = own;
  const radius: number = wires.radius;
  let least: number = found;
  const around: number = other.boundRadius;

  writeRotationMatrix(MATRIX, rotation.x, rotation.y, rotation.z, rotation.w);
  const m00: number = MATRIX[0]!;
  const m01: number = MATRIX[1]!;
  const m02: number = MATRIX[2]!;
  const m10: number = MATRIX[3]!;
  const m11: number = MATRIX[4]!;
  const m12: number = MATRIX[5]!;
  const m20: number = MATRIX[6]!;
  const m21: number = MATRIX[7]!;
  const m22: number = MATRIX[8]!;
  const cx: number = centre.x;
  const cy: number = centre.y;
  const cz: number = centre.z;

  function toWorld(p: IAutoMovieVector3): IAutoMovieVector3 {
    const px: number = p.x;
    const py: number = p.y;
    const pz: number = p.z;
    return {
      x: cx + m00 * px + m01 * py + m02 * pz,
      y: cy + m10 * px + m11 * py + m12 * pz,
      z: cz + m20 * px + m21 * py + m22 * pz,
    };
  }

  const distance: AutoMovieGeometryPhysics.SegmentDistance =
    other.distance(otherFrame);
  if ("corners" in wires) {
    const corners: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
      wires.corners.length,
    );
    for (let i: number = 0; i < wires.corners.length; ++i)
      corners[i] = toWorld(wires.corners[i]!);
    for (let i: number = 0; i < physicalBoxEdges.length; ++i) {
      const edge = physicalBoxEdges[i]!;
      read(corners[edge[0]]!, corners[edge[1]]!);
    }
  } else {
    const segments = wires.segments;
    for (let i: number = 0; i < segments.length; ++i) {
      const pair = segments[i]!;
      const a: IAutoMovieVector3 = pair[0];
      const b: IAutoMovieVector3 = pair[1];
      const from: IAutoMovieVector3 = toWorld(a);
      read(from, a === b ? from : toWorld(b));
    }
  }
  return least;

  function read(from: IAutoMovieVector3, to: IAutoMovieVector3): void {
    const bound: number = least + around + radius;
    if (bound <= 0) return;

    // Inline point-to-segment squared distance against the other shape's sphere.
    const fx: number = from.x;
    const fy: number = from.y;
    const fz: number = from.z;
    const ex: number = to.x - fx;
    const ey: number = to.y - fy;
    const ez: number = to.z - fz;
    const t: number = segmentShare(
      (mx - fx) * ex + (my - fy) * ey + (mz - fz) * ez,
      ex * ex + ey * ey + ez * ez,
    );
    const dx: number = mx - (fx + ex * t);
    const dy: number = my - (fy + ey * t);
    const dz: number = mz - (fz + ez * t);
    const squaredDistance: number = dx * dx + dy * dy + dz * dz;
    const squaredBound: number = bound * bound;
    if (
      squaredDistance >= squaredBound &&
      squaredBound >= MINIMUM_NORMAL_BINARY64 &&
      squaredBound <= Number.MAX_VALUE
    )
      return;

    // The wire has one radius, so widening follows the bare segment minimum.
    const measured: number = distance(from, to) - radius;
    if (measured < least) least = measured;
  }
}

/** A shape's frame, wires, bounding sphere, convex core and distance readers. */
interface IShapeDistance {
  frame: ReturnType<typeof preparePhysicalShapeFrame>;
  wires: AutoMovieGeometryPhysicsPairDistanceTypes.IWires | IBoxWires;
  distance: ReturnType<typeof preparePhysicalShapeDistanceFromFrame>;
  core: IConvexCore;
  coreRadius: number;
  boundCenterX: number;
  boundCenterY: number;
  boundCenterZ: number;
  hasBoundOffset: boolean;
  boundRadius: number;
  tolerance: number;
}

/** Box wires, whose edges share signed corners through a fixed topology. */
interface IBoxWires {
  corners: readonly IAutoMovieVector3[];
  radius: 0;
}
