import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeNearest,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/IHullSegmentSimplex";
import type { IHullSegmentVertex } from "../convex-hull/physical-hull/hullSegment/IHullSegmentVertex";
import type { IHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/IHullSegmentWorkspace";
import { combineHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/combineHullSegmentSimplex";
import { createHullSegmentWorkspace } from "../convex-hull/physical-hull/hullSegment/createHullSegmentWorkspace";
import { isolateHullSegmentVertex } from "../convex-hull/physical-hull/hullSegment/isolateHullSegmentVertex";
import { reduceHullSegmentSimplex } from "../convex-hull/physical-hull/hullSegment/reduceHullSegmentSimplex";
import { segmentBoxBound } from "../physical-geometry/segmentBoxBound";
import type {
  IPhysicalShapeFrame,
} from "../physical-shape/frame/IPhysicalShapeFrame";
import { physicalBoxEdges } from "../physical-shape/pair/physicalBoxEdges";
import type {
  IPhysicalShapePenetration,
} from "../physical-shape/penetration/IPhysicalShapePenetration";
import {
  physicalShapePenetration,
} from "../physical-shape/penetration/physicalShapePenetration";
import {
  placePhysicalShapeSupportFrame,
} from "../physical-shape/support/placePhysicalShapeSupportFrame";
import { addScaled, scale, subtract } from "../vectors/vector3";
import { CONTACT_BOX_CORNERS } from "./CONTACT_BOX_CORNERS";
import { CONTACT_CONVEX_CORE } from "./CONTACT_CONVEX_CORE";
import { CONTACT_SUPPORT_FRAME } from "./CONTACT_SUPPORT_FRAME";
import type { IContactConvexCore } from "./IContactConvexCore";
import type { IShapeContact } from "./IShapeContact";
import { SHAPE_NEAREST_AT } from "./SHAPE_NEAREST_AT";
import type { ShapeNearestAt } from "./ShapeNearestAt";
import { readRoundPair } from "./readRoundPair";

// Re-entrancy-guarded overwritten GJK contact workspace; nested calls allocate fresh.
let sharedContactWork: IContactGjkWorkspace | undefined =
  createContactGjkWorkspace();

export function readShapePairContact(
  a: IShapeContact,
  b: IShapeContact,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  placedBounds?: readonly [
    IAutoMoviePhysicalShapeBounds.IResult,
    IAutoMoviePhysicalShapeBounds.IResult,
  ],
): IAutoMoviePhysicalShapePairContact {
  if (a.round !== null && b.round !== null)
    return readRoundPair(a.round, b.round, poseA, poseB);
  const radiusA: number = a.radius;
  const radiusB: number = b.radius;

  let cachedFrameA: IPhysicalShapeFrame | undefined;
  let cachedFrameB: IPhysicalShapeFrame | undefined;
  const coreA: IContactConvexCore | undefined = a[CONTACT_CONVEX_CORE];
  const coreB: IContactConvexCore | undefined = b[CONTACT_CONVEX_CORE];

  // Direct convex-vs-convex GJK closest-point query in A's local frame
  // (JoltPhysics `GJKClosestPoint.h`, 7f019b736a, MIT): solves separated
  // cores in one GJK pass and jumps straight to EPA on core overlap,
  // skipping O(E_A + E_B) wire-by-wire nearest queries.
  if (
    coreA !== undefined &&
    coreB !== undefined &&
    coreA.gjkReady &&
    coreB.gjkReady
  ) {
    cachedFrameA = a.frame(poseA);
    cachedFrameB = b.frame(poseB);
    const gjk: IContactGjkOutcome = solveConvexPairContact(
      coreA,
      coreB,
      cachedFrameA,
      cachedFrameB,
      radiusA,
      radiusB,
    );
    if (gjk.kind === "separated") return gjk.contact;
    if (gjk.kind === "overlapping") {
      const deep: IPhysicalShapePenetration | null = physicalShapePenetration(
        a.support(
          a[CONTACT_SUPPORT_FRAME] === true
            ? placePhysicalShapeSupportFrame(
                cachedFrameA.rotation,
                cachedFrameA.centre,
              )
            : a.place(poseA),
        ),
        b.support(
          b[CONTACT_SUPPORT_FRAME] === true
            ? placePhysicalShapeSupportFrame(
                cachedFrameB.rotation,
                cachedFrameB.centre,
              )
            : b.place(poseB),
        ),
      );
      if (deep !== null) {
        return {
          distance: -(deep.depth + radiusA + radiusB),
          normal: deep.normal,
          pointA: addScaled(deep.pointA, deep.normal, radiusA),
          pointB: addScaled(deep.pointB, deep.normal, -radiusB),
        };
      }
    }
  }

  // Exact wire-vs-solid fallback for grazing touch (core = 0), sub-EPA
  // overlap, or degenerate/extreme cores.
  let best: IAutoMoviePhysicalShapePairContact | null = null;
  let core: number = Infinity;
  let frameA: IPhysicalShapeFrame | undefined =
    a[CONTACT_SUPPORT_FRAME] === true ? cachedFrameA : undefined;
  let frameB: IPhysicalShapeFrame | undefined =
    b[CONTACT_SUPPORT_FRAME] === true ? cachedFrameB : undefined;
  for (const first of [true, false]) {
    const {
      frame,
      wires,
      [CONTACT_BOX_CORNERS]: localCorners,
      [CONTACT_SUPPORT_FRAME]: shareFrame,
    }: IShapeContact = first ? a : b;
    const { bounds: boundsAt, nearest }: IShapeContact = first ? b : a;
    const nearestAt: ShapeNearestAt | undefined = nearest[SHAPE_NEAREST_AT];
    const pose: IAutoMovieRigidTransform = first ? poseA : poseB;
    const otherPose: IAutoMovieRigidTransform = first ? poseB : poseA;
    const placed: IPhysicalShapeFrame =
      (first ? cachedFrameA : cachedFrameB) ?? frame(pose);
    const { centre, rotation }: IPhysicalShapeFrame = placed;
    if (shareFrame === true) {
      if (first) frameA = placed;
      else frameB = placed;
    }

    const qx: number = rotation.x;
    const qy: number = rotation.y;
    const qz: number = rotation.z;
    const qw: number = rotation.w;
    const xx: number = 2 * qx * qx;
    const yy: number = 2 * qy * qy;
    const zz: number = 2 * qz * qz;
    const xy: number = 2 * qx * qy;
    const xz: number = 2 * qx * qz;
    const yz: number = 2 * qy * qz;
    const wx: number = 2 * qw * qx;
    const wy: number = 2 * qw * qy;
    const wz: number = 2 * qw * qz;
    const m00: number = 1 - yy - zz;
    const m01: number = xy - wz;
    const m02: number = xz + wy;
    const m10: number = xy + wz;
    const m11: number = 1 - xx - zz;
    const m12: number = yz - wx;
    const m20: number = xz - wy;
    const m21: number = yz + wx;
    const m22: number = 1 - xx - yy;
    const cx: number = centre.x;
    const cy: number = centre.y;
    const cz: number = centre.z;

    let bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined =
      placedBounds?.[first ? 1 : 0];
    let readNearest: ReturnType<ShapeNearestAt> | undefined;
    const corners: IAutoMovieVector3[] | undefined = localCorners?.map(place);
    let edge: number = 0;
    for (const [wireA, wireB] of wires.segments) {
      let from: IAutoMovieVector3;
      let to: IAutoMovieVector3;
      if (corners === undefined) {
        from = place(wireA);
        to = wireA === wireB ? from : place(wireB);
      } else {
        const [i, j] = physicalBoxEdges[edge++]!;
        from = corners[i]!;
        to = corners[j]!;
      }

      if (best !== null) {
        if (bounds === undefined) bounds = boundsAt(otherPose);
        if (segmentBoxBound(bounds, from, to) - wires.radius >= best.distance)
          continue;
      }
      const near: IAutoMoviePhysicalShapeNearest.IResult =
        nearestAt === undefined
          ? nearest(otherPose, from, to)
          : (readNearest ??= nearestAt(otherPose))(from, to);
      const distance: number = near.distance - wires.radius;
      if (best !== null && distance >= best.distance) continue;

      const own: IAutoMovieVector3 = subtract(
        near.at,
        scale(near.normal, wires.radius),
      );
      core = near.distance;
      best = first
        ? {
            distance,
            normal: scale(near.normal, -1),
            pointA: own,
            pointB: near.point,
          }
        : { distance, normal: near.normal, pointA: near.point, pointB: own };
    }

    function place(local: IAutoMovieVector3): IAutoMovieVector3 {
      const px: number = local.x;
      const py: number = local.y;
      const pz: number = local.z;
      return {
        x: cx + m00 * px + m01 * py + m02 * pz,
        y: cy + m10 * px + m11 * py + m12 * pz,
        z: cz + m20 * px + m21 * py + m22 * pz,
      };
    }
  }

  if (core <= 0) {
    const deep: IPhysicalShapePenetration | null = physicalShapePenetration(
      a.support(
        frameA === undefined
          ? a.place(poseA)
          : placePhysicalShapeSupportFrame(frameA.rotation, frameA.centre),
      ),
      b.support(
        frameB === undefined
          ? b.place(poseB)
          : placePhysicalShapeSupportFrame(frameB.rotation, frameB.centre),
      ),
    );
    if (deep !== null) {
      return {
        distance: -(deep.depth + radiusA + radiusB),
        normal: deep.normal,
        pointA: addScaled(deep.pointA, deep.normal, radiusA),
        pointB: addScaled(deep.pointB, deep.normal, -radiusB),
      };
    }
  }
  return best!;
}

interface IContactGjkWorkspace {
  readonly gjk: IHullSegmentWorkspace;
  readonly aPoints: Float64Array;
  readonly bPoints: Float64Array;
}

type IContactGjkOutcome =
  | {
      readonly kind: "separated";
      readonly contact: IAutoMoviePhysicalShapePairContact;
    }
  | { readonly kind: "overlapping" }
  | { readonly kind: "fallback" };

const OVERLAPPING: IContactGjkOutcome = { kind: "overlapping" };
const FALLBACK: IContactGjkOutcome = { kind: "fallback" };

function createContactGjkWorkspace(): IContactGjkWorkspace {
  return {
    gjk: createHullSegmentWorkspace(),
    aPoints: new Float64Array(12),
    bPoints: new Float64Array(12),
  };
}

function solveConvexPairContact(
  coreA: IContactConvexCore,
  coreB: IContactConvexCore,
  frameA: IPhysicalShapeFrame,
  frameB: IPhysicalShapeFrame,
  radiusA: number,
  radiusB: number,
): IContactGjkOutcome {
  // Rotation matrix M_A of frameA (maps A-local -> world).
  const aq: IAutoMovieQuaternion = frameA.rotation;
  const bq: IAutoMovieQuaternion = frameB.rotation;
  const aqx: number = aq.x;
  const aqy: number = aq.y;
  const aqz: number = aq.z;
  const aqw: number = aq.w;
  const axx: number = 2 * aqx * aqx;
  const ayy: number = 2 * aqy * aqy;
  const azz: number = 2 * aqz * aqz;
  const axy: number = 2 * aqx * aqy;
  const axz: number = 2 * aqx * aqz;
  const ayz: number = 2 * aqy * aqz;
  const awx: number = 2 * aqw * aqx;
  const awy: number = 2 * aqw * aqy;
  const awz: number = 2 * aqw * aqz;
  const a00: number = 1 - ayy - azz;
  const a01: number = axy - awz;
  const a02: number = axz + awy;
  const a10: number = axy + awz;
  const a11: number = 1 - axx - azz;
  const a12: number = ayz - awx;
  const a20: number = axz - awy;
  const a21: number = ayz + awx;
  const a22: number = 1 - axx - ayy;

  // Relative translation tRel = M_A^T * (centreB - centreA).
  const dcx: number = frameB.centre.x - frameA.centre.x;
  const dcy: number = frameB.centre.y - frameA.centre.y;
  const dcz: number = frameB.centre.z - frameA.centre.z;
  // Guard before rotation multiplication so wide separations cannot overflow binary64.
  if (Math.abs(dcx) >= 1e140 || Math.abs(dcy) >= 1e140 || Math.abs(dcz) >= 1e140)
    return FALLBACK;
  const tx: number = a00 * dcx + a10 * dcy + a20 * dcz;
  const ty: number = a01 * dcx + a11 * dcy + a21 * dcz;
  const tz: number = a02 * dcx + a12 * dcy + a22 * dcz;

  if (Math.abs(tx) >= 1e140 || Math.abs(ty) >= 1e140 || Math.abs(tz) >= 1e140)
    return FALLBACK;

  // Relative rotation qRel = conj(qA) * qB -> 3x3 matrix R (maps B-local -> A-local).
  const iax: number = -aqx;
  const iay: number = -aqy;
  const iaz: number = -aqz;
  const iaw: number = aqw;
  const rx: number = iaw * bq.x + iax * bq.w + iay * bq.z - iaz * bq.y;
  const ry: number = iaw * bq.y - iax * bq.z + iay * bq.w + iaz * bq.x;
  const rz: number = iaw * bq.z + iax * bq.y - iay * bq.x + iaz * bq.w;
  const rw: number = iaw * bq.w - iax * bq.x - iay * bq.y - iaz * bq.z;
  const rxx: number = 2 * rx * rx;
  const ryy: number = 2 * ry * ry;
  const rzz: number = 2 * rz * rz;
  const rxy: number = 2 * rx * ry;
  const rxz: number = 2 * rx * rz;
  const ryz: number = 2 * ry * rz;
  const rwx: number = 2 * rw * rx;
  const rwy: number = 2 * rw * ry;
  const rwz: number = 2 * rw * rz;
  const r00: number = 1 - ryy - rzz;
  const r01: number = rxy - rwz;
  const r02: number = rxz + rwy;
  const r10: number = rxy + rwz;
  const r11: number = 1 - rxx - rzz;
  const r12: number = ryz - rwx;
  const r20: number = rxz - rwy;
  const r21: number = ryz + rwx;
  const r22: number = 1 - rxx - ryy;

  const borrowed: IContactGjkWorkspace | undefined = sharedContactWork;
  sharedContactWork = undefined;
  const work: IContactGjkWorkspace = borrowed ?? createContactGjkWorkspace();

  try {
    const gjk: IHullSegmentWorkspace = work.gjk;
    const aPoints: Float64Array = work.aPoints;
    const bPoints: Float64Array = work.bPoints;
    const supports: readonly IHullSegmentVertex[] = gjk.supports;

    function support(
      dx: number,
      dy: number,
      dz: number,
      out: IHullSegmentVertex,
    ): void {
      let ax: number = 0;
      let ay: number = 0;
      let az: number = 0;
      let idA: number = 0;
      if (coreA.kind === "hull") {
        const coords: Float64Array = coreA.coords;
        const count: number = coreA.count;
        let most: number = -Infinity;
        for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
          const along: number =
            coords[o]! * dx + coords[o + 1]! * dy + coords[o + 2]! * dz;
          if (along > most) {
            most = along;
            idA = i;
          }
        }
        const base: number = idA * 3;
        ax = coords[base]!;
        ay = coords[base + 1]!;
        az = coords[base + 2]!;
      } else if (coreA.kind === "box") {
        const sx: number = dx >= 0 ? 1 : -1;
        const sy: number = dy >= 0 ? 1 : -1;
        const sz: number = dz >= 0 ? 1 : -1;
        ax = sx * coreA.hx;
        ay = sy * coreA.hy;
        az = sz * coreA.hz;
        idA = (sx > 0 ? 1 : 0) | (sy > 0 ? 2 : 0) | (sz > 0 ? 4 : 0);
      } else if (coreA.kind === "capsule") {
        if (dy >= 0) {
          ay = coreA.halfLength;
          idA = 1;
        } else {
          ay = -coreA.halfLength;
          idA = 0;
        }
      }

      const bdx: number = -(r00 * dx + r10 * dy + r20 * dz);
      const bdy: number = -(r01 * dx + r11 * dy + r21 * dz);
      const bdz: number = -(r02 * dx + r12 * dy + r22 * dz);
      let bx: number = 0;
      let by: number = 0;
      let bz: number = 0;
      let idB: number = 0;
      if (coreB.kind === "hull") {
        const coords: Float64Array = coreB.coords;
        const count: number = coreB.count;
        let most: number = -Infinity;
        for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
          const along: number =
            coords[o]! * bdx + coords[o + 1]! * bdy + coords[o + 2]! * bdz;
          if (along > most) {
            most = along;
            idB = i;
          }
        }
        const base: number = idB * 3;
        bx = coords[base]!;
        by = coords[base + 1]!;
        bz = coords[base + 2]!;
      } else if (coreB.kind === "box") {
        const sx: number = bdx >= 0 ? 1 : -1;
        const sy: number = bdy >= 0 ? 1 : -1;
        const sz: number = bdz >= 0 ? 1 : -1;
        bx = sx * coreB.hx;
        by = sy * coreB.hy;
        bz = sz * coreB.hz;
        idB = (sx > 0 ? 1 : 0) | (sy > 0 ? 2 : 0) | (sz > 0 ? 4 : 0);
      } else if (coreB.kind === "capsule") {
        if (bdy >= 0) {
          by = coreB.halfLength;
          idB = 1;
        } else {
          by = -coreB.halfLength;
          idB = 0;
        }
      }

      const bAx: number = r00 * bx + r01 * by + r02 * bz + tx;
      const bAy: number = r10 * bx + r11 * by + r12 * bz + ty;
      const bAz: number = r20 * bx + r21 * by + r22 * bz + tz;
      const offset: number = out.slot * 3;
      aPoints[offset] = ax;
      aPoints[offset + 1] = ay;
      aPoints[offset + 2] = az;
      bPoints[offset] = bAx;
      bPoints[offset + 1] = bAy;
      bPoints[offset + 2] = bAz;
      out.vertex = idA;
      out.end = idB;
      out.w.x = ax - bAx;
      out.w.y = ay - bAy;
      out.w.z = az - bAz;
    }

    const first: IHullSegmentVertex = supports[0]!;
    const hasOffset: boolean = tx !== 0 || ty !== 0 || tz !== 0;
    support(
      hasOffset ? -tx : 1,
      hasOffset ? -ty : 0,
      hasOffset ? -tz : 0,
      first,
    );
    let simplex: IHullSegmentSimplex = gjk.first;
    let reduced: IHullSegmentSimplex = gjk.second;
    isolateHullSegmentVertex(simplex, first);
    let used: number = 1;
    let v: IAutoMovieVector3 = first.w;
    let maxSq: number = v.x * v.x + v.y * v.y + v.z * v.z;

    function buildSeparated(
      finalSimplex: IHullSegmentSimplex,
      vx: number,
      vy: number,
      vz: number,
      vLen: number,
    ): IContactGjkOutcome {
      let pAx: number = 0;
      let pAy: number = 0;
      let pAz: number = 0;
      let pBx: number = 0;
      let pBy: number = 0;
      let pBz: number = 0;
      for (let i: number = 0; i < finalSimplex.size; ++i) {
        const w: number = finalSimplex.weights[i]!;
        const off: number = finalSimplex.vertices[i]!.slot * 3;
        pAx += w * aPoints[off]!;
        pAy += w * aPoints[off + 1]!;
        pAz += w * aPoints[off + 2]!;
        pBx += w * bPoints[off]!;
        pBy += w * bPoints[off + 1]!;
        pBz += w * bPoints[off + 2]!;
      }
      const invLen: number = 1 / vLen;
      const nlx: number = -vx * invLen;
      const nly: number = -vy * invLen;
      const nlz: number = -vz * invLen;
      const wAx: number = pAx + nlx * radiusA;
      const wAy: number = pAy + nly * radiusA;
      const wAz: number = pAz + nlz * radiusA;
      const wBx: number = pBx - nlx * radiusB;
      const wBy: number = pBy - nly * radiusB;
      const wBz: number = pBz - nlz * radiusB;
      const cx: number = frameA.centre.x;
      const cy: number = frameA.centre.y;
      const cz: number = frameA.centre.z;
      return {
        kind: "separated",
        contact: {
          distance: vLen - radiusA - radiusB,
          normal: {
            x: a00 * nlx + a01 * nly + a02 * nlz,
            y: a10 * nlx + a11 * nly + a12 * nlz,
            z: a20 * nlx + a21 * nly + a22 * nlz,
          },
          pointA: {
            x: cx + a00 * wAx + a01 * wAy + a02 * wAz,
            y: cy + a10 * wAx + a11 * wAy + a12 * wAz,
            z: cz + a20 * wAx + a21 * wAy + a22 * wAz,
          },
          pointB: {
            x: cx + a00 * wBx + a01 * wBy + a02 * wBz,
            y: cy + a10 * wBx + a11 * wBy + a12 * wBz,
            z: cz + a20 * wBx + a21 * wBy + a22 * wBz,
          },
        },
      };
    }

    for (let step: number = 0; step < 64; ++step) {
      const vx: number = v.x;
      const vy: number = v.y;
      const vz: number = v.z;
      const vv: number = vx * vx + vy * vy + vz * vz;
      if (vv > maxSq) maxSq = vv;
      const overlapSq: number = 1e-28 * (maxSq > 1e-300 ? maxSq : 1e-300);
      if (vv <= overlapSq) return OVERLAPPING;

      let free: number = 0;
      while ((used & (1 << free)) !== 0) ++free;
      const next: IHullSegmentVertex = supports[free]!;
      support(-vx, -vy, -vz, next);

      const nSq: number =
        next.w.x * next.w.x + next.w.y * next.w.y + next.w.z * next.w.z;
      if (nSq > maxSq) maxSq = nSq;

      const vDotW: number =
        vx * next.w.x + vy * next.w.y + vz * next.w.z;
      if (vv - vDotW <= 1e-14 * vv)
        return buildSeparated(simplex, vx, vy, vz, Math.sqrt(vv));

      let duplicate: boolean = false;
      for (let i: number = 0; i < simplex.size; ++i) {
        const prior: IHullSegmentVertex = simplex.vertices[i]!;
        if (prior.vertex === next.vertex && prior.end === next.end) {
          duplicate = true;
          break;
        }
      }
      if (duplicate) {
        if (vDotW > 0)
          return buildSeparated(simplex, vx, vy, vz, Math.sqrt(vv));
        return FALLBACK;
      }

      simplex.vertices[simplex.size++] = next;
      if (!reduceHullSegmentSimplex(simplex, reduced, gjk)) return OVERLAPPING;
      const u: IAutoMovieVector3 = combineHullSegmentSimplex(reduced, gjk.ray);
      const uu: number = u.x * u.x + u.y * u.y + u.z * u.z;
      if (uu >= vv) {
        --simplex.size;
        if (vDotW > 0)
          return buildSeparated(simplex, vx, vy, vz, Math.sqrt(vv));
        return FALLBACK;
      }

      const previous: IHullSegmentSimplex = simplex;
      simplex = reduced;
      reduced = previous;
      v = u;
      used = 0;
      for (let i: number = 0; i < simplex.size; ++i)
        used |= 1 << simplex.vertices[i]!.slot;
    }
    return FALLBACK;
  } finally {
    if (borrowed !== undefined) sharedContactWork = borrowed;
  }
}
