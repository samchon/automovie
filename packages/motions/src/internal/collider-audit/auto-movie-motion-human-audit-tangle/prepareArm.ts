import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysics,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import type { IHumanAuditPreparedShapes } from "../IHumanAuditPreparedShapes";
import type { IHumanAuditProbeBall } from "../IHumanAuditProbeBall";
import type { IArmPair } from "./IArmPair";
import { armPairs } from "./armPairs";

const ORDINARY_MIN: number = 2 ** -1000;
const ORDINARY_MAX: number = 2 ** 1000;

/**
 * How far one arm's segments (the upper arm, the forearm, the hand and its
 * fingers) pass into the rest of the same body beyond their reference depths,
 * as degrees of turn at the shoulder: each probe's excess depth over its
 * distance from the shoulder joint. The reading the tangle audit makes of the
 * arm, in the unit a range of motion overshoot has, so a law that keeps an
 * arm clear keeps it clear by this audit's measure.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter among: Which of the arm's segments are read, against which of the
 * body's, and the depth past the reference each probe is allowed
 * (`IAmong`); every segment of the arm against the rest of the body, with
 * none allowed, when absent.
 * Parameter unfilteredAllowance: Depth in metres when using all cached arm pairs.
 * Returns: The reader on the body's posed bones, their placement in the
 * profile's order, made there when absent, and a monotone predicate for an
 * optional lower-bound decision, every part scored for the maximum when
 * absent. Optional contacts retain each overlapping pair's maximum for
 * simultaneous approach fitting. The scalar result is in degrees; 0 when no probe of the arm lies deeper than at rest or in
 * the quiet stance, by more than `among`'s allowance.
 *
 * The reading's broad phase: a pair whose parts' bounding spheres
 * (`IPart.radius` about `centre`) do not meet is read as clear without its
 * probes, and only a pair whose spheres meet has its probes read. A part's
 * sphere bounds its shapes, so two parts whose spheres do not meet touch
 * nowhere, and no corner probe of either lies in the other, while a corner's
 * reference depth is never below 0. The sphere test therefore proves a pair
 * clear and never refuses one; the probes alone refuse.
 */
export function prepareArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  among?: IAutoMovieMotionHumanAuditTangle.IAmong,
  unfilteredAllowance: number = 0,
): (
  bones: IAutoMovieResolvedBones,
  placed?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  exceeded?: (degrees: number) => boolean,
  report?: (
    probe: AutoMovieHumanoidBone,
    solid: AutoMovieHumanoidBone,
    baseline: number,
    excess: number,
  ) => void,
  contacts?: Map<number, number>,
) => number {
  const allowance: number = among?.allowance ?? unfilteredAllowance;
  const m: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const upper: number =
    side === "left"
      ? AutoMovieCoreBoneIndex.leftUpperArm
      : AutoMovieCoreBoneIndex.rightUpperArm;

  // The pairs the reading visits, in the order it visits them.
  const pairs: readonly IArmPair[] = armPairs(m, side, among);
  const partCount: number = m.parts.length;
  const seen: Uint8Array = new Uint8Array(partCount);
  const activeIndicesList: number[] = [];
  const activeCentres: IAutoMovieVector3[] = [];
  for (let p: number = 0; p < pairs.length; ++p) {
    const pair: IArmPair = pairs[p]!;
    if (seen[pair.i] === 0) {
      seen[pair.i] = 1;
      activeIndicesList.push(pair.i);
      activeCentres.push(pair.mine.centre);
    }
    if (seen[pair.j] === 0) {
      seen[pair.j] = 1;
      activeIndicesList.push(pair.j);
      activeCentres.push(pair.theirs.centre);
    }
  }
  const activeIndices: Int32Array = Int32Array.from(activeIndicesList);
  const activeCount: number = activeIndices.length;
  let place: ReturnType<typeof prepareHumanColliderPlacement> | undefined;
  const shared: IWorkspace = createWorkspace(partCount);
  let busy: boolean = false;

  return (
    bones: IAutoMovieResolvedBones,
    placement?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    exceeded?: (degrees: number) => boolean,
    report?: (
      probe: AutoMovieHumanoidBone,
      solid: AutoMovieHumanoidBone,
      baseline: number,
      excess: number,
    ) => void,
    contacts?: Map<number, number>,
  ): number => {
    if (pairs.length === 0) return 0;
    const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placement ?? (place ??= prepareHumanColliderPlacement(body))(bones);
    const shoulder: IAutoMovieVector3 = bones[upper]!.worldPosition;
    const sx: number = shoulder.x;
    const sy: number = shoulder.y;
    const sz: number = shoulder.z;
    const ownShared: boolean = !busy;
    if (ownShared) busy = true;
    const work: IWorkspace = ownShared ? shared : createWorkspace(partCount);
    const { cx, cy, cz, inverses, touched }: IWorkspace = work;
    let touchedCount: number = 0;

    try {
      // Compute each participating segment's world bounding-sphere centre once.
      for (let a: number = 0; a < activeCount; ++a) {
        const k: number = activeIndices[a]!;
        const pose: IAutoMovieRigidTransform = placed[k]!.pose;
        const pos: IAutoMovieVector3 = pose.position;
        const q: IAutoMovieQuaternion = pose.rotation;
        const c: IAutoMovieVector3 = activeCentres[a]!;
        const qx: number = q.x;
        const qy: number = q.y;
        const qz: number = q.z;
        const qw: number = q.w;
        const vx: number = c.x;
        const vy: number = c.y;
        const vz: number = c.z;
        const tx: number = 2 * (qy * vz - qz * vy);
        const ty: number = 2 * (qz * vx - qx * vz);
        const tz: number = 2 * (qx * vy - qy * vx);
        const rx: number = vx + qw * tx + (qy * tz - qz * ty);
        const ry: number = vy + qw * ty + (qz * tx - qx * tz);
        const rz: number = vz + qw * tz + (qx * ty - qy * tx);
        if (
          Math.abs(rx) < Infinity &&
          Math.abs(ry) < Infinity &&
          Math.abs(rz) < Infinity
        ) {
          cx[k] = pos.x + rx;
          cy[k] = pos.y + ry;
          cz[k] = pos.z + rz;
        } else {
          const rotated: IAutoMovieVector3 =
            AutoMovieCoreQuaternion.rotateVector(q, c);
          cx[k] = pos.x + rotated.x;
          cy[k] = pos.y + rotated.y;
          cz[k] = pos.z + rotated.z;
        }
      }

      let worst: number = 0;
      const pairCount: number = pairs.length;
      for (let p: number = 0; p < pairCount; ++p) {
        const pair: IArmPair = pairs[p]!;
        const i: number = pair.i;
        const j: number = pair.j;
        const dx: number = cx[i]! - cx[j]!;
        const dy: number = cy[i]! - cy[j]!;
        const dz: number = cz[i]! - cz[j]!;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq >= ORDINARY_MIN && sq <= ORDINARY_MAX) {
          if (sq >= pair.outsideSquared || Math.sqrt(sq) >= pair.reach)
            continue;
        } else if (sq === 0) {
          if (0 >= pair.reach) continue;
        } else {
          const dist: number = AutoMovieCoreVector3.distance(
            { x: cx[i]!, y: cy[i]!, z: cz[i]! },
            { x: cx[j]!, y: cy[j]!, z: cz[j]! },
          );
          if (dist >= pair.reach) continue;
        }

        const poseI: IAutoMovieRigidTransform = placed[i]!.pose;
        const poseJ: IAutoMovieRigidTransform = placed[j]!.pose;

        // Arm probes inside the body segment.
        const previous: number = worst;
        let invJ: IAutoMovieQuaternion | undefined = inverses[j];
        if (invJ === undefined) {
          invJ = AutoMovieCoreQuaternion.inverse(poseJ.rotation);
          inverses[j] = invJ;
          touched[touchedCount++] = j;
        }
        work.stopped = false;
        worst = scoreDirection(
          poseI,
          poseJ.position,
          invJ,
          pair.mine.probes,
          pair.overPacked,
          pair.mine.centre,
          pair.mine.radius,
          pair.theirs.shapes,
          pair.overBaseline,
          allowance,
          sx,
          sy,
          sz,
          shoulder,
          contacts === undefined ? worst : 0,
          exceeded,
          work,
        );
        if (work.stopped) {
          report?.(
            m.parts[i]!.bone,
            m.parts[j]!.bone,
            work.baseline,
            work.excess,
          );
          return worst;
        }

        // The other part's probes inside the arm's part: a corner of the
        // belly lying in the forearm is the same tangle read from the other
        // side, and `preparePose` takes the deeper of the two, so an arm is
        // clear only when neither direction reads a depth.
        let invI: IAutoMovieQuaternion | undefined = inverses[i];
        if (invI === undefined) {
          invI = AutoMovieCoreQuaternion.inverse(poseI.rotation);
          inverses[i] = invI;
          touched[touchedCount++] = i;
        }
        worst = scoreDirection(
          poseJ,
          poseI.position,
          invI,
          pair.theirs.probes,
          pair.underPacked,
          pair.theirs.centre,
          pair.theirs.radius,
          pair.mine.shapes,
          pair.underBaseline,
          allowance,
          sx,
          sy,
          sz,
          shoulder,
          worst,
          exceeded,
          work,
        );
        if (work.stopped) {
          report?.(
            m.parts[j]!.bone,
            m.parts[i]!.bone,
            work.baseline,
            work.excess,
          );
          return worst;
        }
        if (contacts !== undefined) {
          if (worst > 0) contacts.set(p, worst);
          worst = Math.max(previous, worst);
        }
      }
      return worst;
    } finally {
      for (let t: number = 0; t < touchedCount; ++t)
        inverses[touched[t]!] = undefined;
      if (ownShared) busy = false;
    }
  };
}

interface IWorkspace {
  readonly cx: Float64Array;
  readonly cy: Float64Array;
  readonly cz: Float64Array;
  readonly inverses: (IAutoMovieQuaternion | undefined)[];
  readonly touched: number[];
  readonly activeShapes: number[];
  stopped: boolean;
  baseline: number;
  excess: number;
}

/** Allocate per-call centre and lazy-inverse scratch buffers. */
function createWorkspace(partCount: number): IWorkspace {
  return {
    cx: new Float64Array(partCount),
    cy: new Float64Array(partCount),
    cz: new Float64Array(partCount),
    inverses: new Array<IAutoMovieQuaternion | undefined>(partCount),
    touched: new Array<number>(partCount),
    activeShapes: [],
    stopped: false,
    baseline: 0,
    excess: 0,
  };
}

/**
 * Score one probe direction in place, setting `work.stopped` when `exceeded`
 * triggers early exit.
 */
function scoreDirection(
  fromPose: IAutoMovieRigidTransform,
  toPos: IAutoMovieVector3,
  toInv: IAutoMovieQuaternion,
  probes: readonly IAutoMovieVector3[],
  packedProbes: Float64Array,
  fromCentre: IAutoMovieVector3,
  fromRadius: number,
  toShapes: IHumanAuditPreparedShapes,
  baseline: Float64Array,
  allowance: number,
  sx: number,
  sy: number,
  sz: number,
  shoulder: IAutoMovieVector3,
  initialWorst: number,
  exceeded: ((degrees: number) => boolean) | undefined,
  work: IWorkspace,
): number {
  const {
    shapes,
    balls,
    localHulls,
    bounds,
    distances,
    allHulls,
  }: IHumanAuditPreparedShapes = toShapes;
  const shapeCount: number = shapes.length;
  if (shapeCount === 0) return initialWorst;
  const usePacked: boolean = allHulls && allowance > -Infinity;
  if (usePacked && packedProbes.length === 0) return initialWorst;

  const fromPos: IAutoMovieVector3 = fromPose.position;
  const fromRot: IAutoMovieQuaternion = fromPose.rotation;
  const ix: number = toInv.x;
  const iy: number = toInv.y;
  const iz: number = toInv.z;
  const iw: number = toInv.w;
  const fx: number = fromRot.x;
  const fy: number = fromRot.y;
  const fz: number = fromRot.z;
  const fw: number = fromRot.w;

  // `rotation = multiply(toInv, fromRot)`
  const rx: number = iw * fx + ix * fw + iy * fz - iz * fy;
  const ry: number = iw * fy - ix * fz + iy * fw + iz * fx;
  const rz: number = iw * fz + ix * fy - iy * fx + iz * fw;
  const rw: number = iw * fw - ix * fx - iy * fy - iz * fz;

  // Precompute 3x3 rotation matrix once per direction (9 mults vs 18 per probe).
  const xx: number = rx * rx;
  const yy: number = ry * ry;
  const zz: number = rz * rz;
  const xy: number = rx * ry;
  const xz: number = rx * rz;
  const yz: number = ry * rz;
  const wxr: number = rw * rx;
  const wyr: number = rw * ry;
  const wzr: number = rw * rz;
  const m00: number = 1 - 2 * (yy + zz);
  const m01: number = 2 * (xy - wzr);
  const m02: number = 2 * (xz + wyr);
  const m10: number = 2 * (xy + wzr);
  const m11: number = 1 - 2 * (xx + zz);
  const m12: number = 2 * (yz - wxr);
  const m20: number = 2 * (xz - wyr);
  const m21: number = 2 * (yz + wxr);
  const m22: number = 1 - 2 * (xx + yy);

  // `position = rotateVector(toInv, subtract(fromPos, toPos))`
  const dpx: number = fromPos.x - toPos.x;
  const dpy: number = fromPos.y - toPos.y;
  const dpz: number = fromPos.z - toPos.z;
  const ptx: number = 2 * (iy * dpz - iz * dpy);
  const pty: number = 2 * (iz * dpx - ix * dpz);
  const ptz: number = 2 * (ix * dpy - iy * dpx);
  let posX: number = dpx + iw * ptx + (iy * ptz - iz * pty);
  let posY: number = dpy + iw * pty + (iz * ptx - ix * ptz);
  let posZ: number = dpz + iw * ptz + (ix * pty - iy * ptx);
  if (
    !(
      Math.abs(posX) < Infinity &&
      Math.abs(posY) < Infinity &&
      Math.abs(posZ) < Infinity
    )
  ) {
    const recovered: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      toInv,
      { x: dpx, y: dpy, z: dpz },
    );
    posX = recovered.x;
    posY = recovered.y;
    posZ = recovered.z;
  }

  // Cull individual shapes against the `from` part's bounding sphere in `to` space
  // and build the union AABB of surviving shapes for fast per-probe rejection.
  const fcx: number =
    posX + m00 * fromCentre.x + m01 * fromCentre.y + m02 * fromCentre.z;
  const fcy: number =
    posY + m10 * fromCentre.x + m11 * fromCentre.y + m12 * fromCentre.z;
  const fcz: number =
    posZ + m20 * fromCentre.x + m21 * fromCentre.y + m22 * fromCentre.z;
  const activeShapes: number[] = work.activeShapes;
  let activeCount: number = 0;
  let uMinX: number = Infinity;
  let uMinY: number = Infinity;
  let uMinZ: number = Infinity;
  let uMaxX: number = -Infinity;
  let uMaxY: number = -Infinity;
  let uMaxZ: number = -Infinity;
  for (let s: number = 0; s < shapeCount; ++s) {
    const ball: IHumanAuditProbeBall = balls[s]!;
    const sdx: number = fcx - ball.centre.x;
    const sdy: number = fcy - ball.centre.y;
    const sdz: number = fcz - ball.centre.z;
    const ssq: number = sdx * sdx + sdy * sdy + sdz * sdz;
    const reachSum: number = fromRadius + ball.radius;
    if (
      ssq >= ORDINARY_MIN &&
      ssq <= ORDINARY_MAX &&
      Math.sqrt(ssq) >= reachSum
    )
      continue;
    const b: number = s * 6;
    const minX: number = bounds[b]!;
    const minY: number = bounds[b + 1]!;
    const minZ: number = bounds[b + 2]!;
    const maxX: number = bounds[b + 3]!;
    const maxY: number = bounds[b + 4]!;
    const maxZ: number = bounds[b + 5]!;
    // Exact sphere-vs-AABB broad-phase rejection for this shape (Arvo 1990).
    const adx: number = fcx < minX ? minX - fcx : fcx > maxX ? fcx - maxX : 0;
    const ady: number = fcy < minY ? minY - fcy : fcy > maxY ? fcy - maxY : 0;
    const adz: number = fcz < minZ ? minZ - fcz : fcz > maxZ ? fcz - maxZ : 0;
    const asq: number = adx * adx + ady * ady + adz * adz;
    if (
      asq >= ORDINARY_MIN &&
      asq <= ORDINARY_MAX &&
      Math.sqrt(asq) >= fromRadius
    )
      continue;
    if (minX < uMinX) uMinX = minX;
    if (minY < uMinY) uMinY = minY;
    if (minZ < uMinZ) uMinZ = minZ;
    if (maxX > uMaxX) uMaxX = maxX;
    if (maxY > uMaxY) uMaxY = maxY;
    if (maxZ > uMaxZ) uMaxZ = maxZ;
    activeShapes[activeCount++] = s;
  }
  if (activeCount === 0) return initialWorst;

  let worst: number = initialWorst;
  const count: number = usePacked ? packedProbes.length : probes.length;
  const step: number = usePacked ? 4 : 1;
  const singleShape: number = activeCount === 1 ? activeShapes[0]! : -1;
  const singleBall: IHumanAuditProbeBall | undefined =
    singleShape >= 0 ? balls[singleShape] : undefined;
  const singleDistance: AutoMovieCorePhysics.SegmentDistance | undefined =
    singleShape >= 0 ? distances[singleShape] : undefined;
  const singlePlanes: Float64Array | undefined =
    singleShape >= 0 ? localHulls[singleShape] : undefined;

  for (let k: number = 0; k < count; k += step) {
    let px: number;
    let py: number;
    let pz: number;
    let base: number;
    if (usePacked) {
      px = packedProbes[k]!;
      py = packedProbes[k + 1]!;
      pz = packedProbes[k + 2]!;
      base = packedProbes[k + 3]!;
    } else {
      base = baseline[k]!;
      const probe: IAutoMovieVector3 = probes[k]!;
      px = probe.x;
      py = probe.y;
      pz = probe.z;
    }
    const lx: number = posX + m00 * px + m01 * py + m02 * pz;
    if (lx < uMinX || lx > uMaxX) continue;
    const ly: number = posY + m10 * px + m11 * py + m12 * pz;
    if (ly < uMinY || ly > uMaxY) continue;
    const lz: number = posZ + m20 * px + m21 * py + m22 * pz;
    if (lz < uMinZ || lz > uMaxZ) continue;
    let local: IAutoMovieVector3 | undefined;
    let deepest: number = 0;
    const threshold: number = base + allowance;
    if (singleShape >= 0) {
      const ball: IHumanAuditProbeBall = singleBall!;
      const bx: number = lx - ball.centre.x;
      const by: number = ly - ball.centre.y;
      const bz: number = lz - ball.centre.z;
      const squared: number = bx * bx + by * by + bz * bz;
      const ordinary: boolean =
        squared >= ORDINARY_MIN && squared <= ORDINARY_MAX;
      if (ordinary && squared >= ball.outsideSquared) continue;
      const apart: number = ordinary
        ? Math.sqrt(squared)
        : AutoMovieCoreVector3.distance(
            (local ??= { x: lx, y: ly, z: lz }),
            ball.centre,
          );
      if (apart >= ball.radius) continue;
      if (singleDistance !== undefined) {
        const point: IAutoMovieVector3 = (local ??= { x: lx, y: ly, z: lz });
        deepest = Math.max(0, -singleDistance(point, point));
      } else {
        const planes: Float64Array = singlePlanes!;
        let inside: number = Infinity;
        const planeLen: number = planes.length;
        for (let f: number = 0; f < planeLen; f += 4) {
          const d: number =
            planes[f + 3]! -
            (planes[f]! * lx + planes[f + 1]! * ly + planes[f + 2]! * lz);
          if (d < inside) {
            inside = d;
            if (inside <= 0 || inside <= threshold) break;
          }
        }
        if (inside !== Infinity && inside > 0) deepest = inside;
      }
    } else {
      for (let a: number = 0; a < activeCount; ++a) {
        const s: number = activeShapes[a]!;
        const b: number = s * 6;
        if (
          lx < bounds[b]! ||
          lx > bounds[b + 3]! ||
          ly < bounds[b + 1]! ||
          ly > bounds[b + 4]! ||
          lz < bounds[b + 2]! ||
          lz > bounds[b + 5]!
        )
          continue;
        const ball: IHumanAuditProbeBall = balls[s]!;
        const bx: number = lx - ball.centre.x;
        const by: number = ly - ball.centre.y;
        const bz: number = lz - ball.centre.z;
        const squared: number = bx * bx + by * by + bz * bz;
        const ordinary: boolean =
          squared >= ORDINARY_MIN && squared <= ORDINARY_MAX;
        if (ordinary && squared >= ball.outsideSquared) continue;
        const apart: number = ordinary
          ? Math.sqrt(squared)
          : AutoMovieCoreVector3.distance(
              (local ??= { x: lx, y: ly, z: lz }),
              ball.centre,
            );
        if (apart >= ball.radius) continue;
        const distance: AutoMovieCorePhysics.SegmentDistance | undefined =
          distances[s];
        if (distance !== undefined) {
          const point: IAutoMovieVector3 = (local ??= { x: lx, y: ly, z: lz });
          deepest = Math.max(deepest, -distance(point, point));
          continue;
        }
        const planes: Float64Array = localHulls[s]!;
        let inside: number = Infinity;
        const planeLen: number = planes.length;
        for (let f: number = 0; f < planeLen; f += 4) {
          const d: number =
            planes[f + 3]! -
            (planes[f]! * lx + planes[f + 1]! * ly + planes[f + 2]! * lz);
          if (d < inside) {
            inside = d;
            // Each remaining plane can only lower the depth.
            if (inside <= deepest || inside <= threshold) break;
          }
        }
        if (inside !== Infinity && inside > deepest) deepest = inside;
      }
    }
    const excess: number = deepest - base - allowance;
    if (excess <= 0) continue;

    // A positive depth measures and clamps its lever.
    const ltx: number = 2 * (fy * pz - fz * py);
    const lty: number = 2 * (fz * px - fx * pz);
    const ltz: number = 2 * (fx * py - fy * px);
    let wrx: number = px + fw * ltx + (fy * ltz - fz * lty);
    let wry: number = py + fw * lty + (fz * ltx - fx * ltz);
    let wrz: number = pz + fw * ltz + (fx * lty - fy * ltx);
    if (
      !(
        Math.abs(wrx) < Infinity &&
        Math.abs(wry) < Infinity &&
        Math.abs(wrz) < Infinity
      )
    ) {
      const recovered: IAutoMovieVector3 =
        AutoMovieCoreQuaternion.rotateVector(fromRot, {
          x: px,
          y: py,
          z: pz,
        });
      wrx = recovered.x;
      wry = recovered.y;
      wrz = recovered.z;
    }
    const wx: number = fromPos.x + wrx;
    const wy: number = fromPos.y + wry;
    const wz: number = fromPos.z + wrz;
    const ldx: number = wx - sx;
    const ldy: number = wy - sy;
    const ldz: number = wz - sz;
    const lsq: number = ldx * ldx + ldy * ldy + ldz * ldz;
    const dist: number =
      lsq >= ORDINARY_MIN && lsq <= ORDINARY_MAX
        ? Math.sqrt(lsq)
        : AutoMovieCoreVector3.distance({ x: wx, y: wy, z: wz }, shoulder);
    const radius: number = Math.max(1e-3, dist);
    worst = Math.max(worst, ((excess / radius) * 180) / Math.PI);
    if (exceeded !== undefined && exceeded(worst)) {
      work.baseline = base;
      work.excess = excess;
      work.stopped = true;
      return worst;
    }
  }
  return worst;
}
