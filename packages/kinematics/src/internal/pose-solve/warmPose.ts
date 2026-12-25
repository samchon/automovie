import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigRoomOperations as Room,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPose,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { placeFrame } from "../frame-reading/placeFrame";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import { movePose } from "./movePose";
import { softminReach } from "./softminReach";

const ORIGIN: Vector = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const DEG_PER_RAD: number = 180 / Math.PI;
const RAD_PER_DEG: number = Math.PI / 180;
const PARALLEL_DOT: number = 0.99;

/**
 * Compute an analytical warm-start pose for unconstrained chains and movable roots:
 * 1. Smooth multi-limb reach-ceiling root shift via C-infinity `softmin` when targeted chains
 *    exceed their comfortable reach.
 * 2. Closed-form 2-segment analytical IK for independent 2-link chains classified purely from
 *    joint axes and offsets (zero joint-name assumptions), supporting both planar 1-DOF roots
 *    and spherical ball roots with single- or multi-axis bend hinges, including stationary
 *    same-body anchor targets.
 *
 * Stated freedoms (`habit === false`) are never modified. Returns `null` when no targeted
 * chain can be analytically warmed.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): smooth reach-ceiling clamping.
 */
export function warmPose(
  problem: IPoseProblem,
  pose: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose | null {
  const { ground, statements, bodies, freedoms } = problem;
  if (bodies.length === 0 || statements.length === 0) return null;

  const scene = sweepScene(ground, pose, []);
  const targetsByBody: Map<number, IChainTarget[]> = new Map();
  const bodyByStaging: Map<number, number> = new Map(
    bodies.map((one, index) => [one.body, index]),
  );

  /** Whether any unknown root or ancestor joint moves this fixed frame. */
  const frameMoves = (fixed: IAutoMovieResolvedFrameFixed): boolean => {
    const bodyPlace: number | undefined = bodyByStaging.get(fixed.body);
    if (bodyPlace === undefined) return false;
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    if (own.root) return true;
    for (
      let link: number = fixed.link;
      link > 0;
      link = own.rig.links[link]!.parent
    ) {
      const info = own.rig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset)
        if (own.columns[info.first + offset]! >= 0) return true;
    }
    return false;
  };

  // Gather position targets whose reference frame is stationary relative to the unknowns.
  for (const statement of statements) {
    const asks = ground.asks.get(statement);
    if (!asks) continue;
    for (const ask of asks) {
      let frame: IAutoMovieResolvedFrameFixed | null = null;
      let targetWorld: Vector | null = null;
      if (ask.type === "place" && ask.shift && ask.frame.type === "fixed") {
        if (!frameMoves(ask.frame)) continue;
        if (ask.in.type === "fixed" && frameMoves(ask.in)) continue;
        const placedIn = placeFrame(scene.placing, ask.in);
        if (!placedIn.success) continue;
        frame = ask.frame;
        targetWorld = V.add(
          placedIn.value.at.position,
          Q.rotateVector(placedIn.value.at.rotation, ask.at.position),
        );
      } else if (
        ask.type === "hold" &&
        ask.surfaces === null &&
        ask.directions.length >= 3
      ) {
        const d0 = ask.directions[0];
        const d1 = ask.directions[1];
        const d2 = ask.directions[2];
        if (
          d0 === null ||
          d1 === null ||
          d2 === null ||
          d0 === undefined ||
          d1 === undefined ||
          d2 === undefined ||
          d0.type !== "range" ||
          d1.type !== "range" ||
          d2.type !== "range" ||
          d0.least !== d0.most ||
          d1.least !== d1.most ||
          d2.least !== d2.most
        )
          continue;
        const aMoves: boolean =
          ask.a.type === "fixed" && frameMoves(ask.a);
        const bMoves: boolean =
          ask.b.type === "fixed" && frameMoves(ask.b);
        if (aMoves === bMoves) continue;
        const offset: Vector = {
          x: d0.least,
          y: d1.least,
          z: d2.least,
        };
        if (bMoves && ask.b.type === "fixed") {
          const placedA = placeFrame(scene.placing, ask.a);
          if (!placedA.success) continue;
          frame = ask.b;
          targetWorld = V.add(
            placedA.value.at.position,
            Q.rotateVector(placedA.value.at.rotation, offset),
          );
        } else if (aMoves && ask.a.type === "fixed") {
          const placedB = placeFrame(scene.placing, ask.b);
          if (!placedB.success) continue;
          frame = ask.a;
          targetWorld = V.subtract(
            placedB.value.at.position,
            Q.rotateVector(placedB.value.at.rotation, offset),
          );
        }
      }
      if (frame === null || targetWorld === null) continue;
      const bodyPlace: number = bodyByStaging.get(frame.body)!;
      const own: IPoseProblem.IBody = bodies[bodyPlace]!;
      const exactSiteIndex: number =
        frame.site >= 0
          ? own.rig.ends.findIndex(({ site }) => frame!.site === site)
          : -1;
      const endIndex: number =
        exactSiteIndex >= 0
          ? exactSiteIndex
          : own.rig.ends.findIndex(
              ({ site }) => own.rig.sites[site]!.link === frame!.link,
            );
      if (endIndex < 0) continue;
      const list: IChainTarget[] = targetsByBody.get(bodyPlace) ?? [];
      if (!list.some((one) => one.end === endIndex)) {
        list.push({ end: endIndex, frame, world: targetWorld });
        targetsByBody.set(bodyPlace, list);
      }
    }
  }
  if (targetsByBody.size === 0) return null;

  const step: Float64Array = new Float64Array(freedoms.length);
  let changed: boolean = false;

  // Step 1: Softmin multi-limb reach-ceiling root shift (carrier-tilt / reach sharing).
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    if (!own.root) continue;
    const rootShiftHabit: boolean =
      freedoms[own.first]!.habit &&
      freedoms[own.first + 1]!.habit &&
      freedoms[own.first + 2]!.habit;
    if (!rootShiftHabit) continue;
    const swept = scene.placing.links[own.body];
    const bodyPose = pose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    let shiftX: number = 0;
    let shiftY: number = 0;
    let shiftZ: number = 0;
    let excessCount: number = 0;
    for (const { end, frame, world } of targets) {
      const chain = own.rig.ends[end]!;
      if (chain.links.length === 0) continue;
      const baseLink: number = chain.links[0]!;
      const baseFrame = frameOfLink(swept.frames, baseLink);
      const boundReach = problem.props.boundReach ?? AutoMovieKinematicsReach.bound;
      const bound = boundReach({
        rig: own.rig,
        from: { link: baseLink, transform: { position: ORIGIN, rotation: IDENTITY } },
        to: { link: frame.link, transform: frame.transform },
        free: null,
        values: bodyPose.values,
      }).value;
      if (bound === null) continue;
      const maxReach: number = bound.most;
      // Ignore degenerate chains shorter than 1e-6 m (numerical floor well below any physical rig segment).
      if (!(maxReach > 1e-6 && maxReach < Infinity)) continue;
      const diff: Vector = V.subtract(world, baseFrame.position);
      const dist: number = V.length(diff);
      if (!(dist < Infinity)) continue;
      const allowed: number = softminReach(dist, maxReach);
      // Warm-start root pull activates only when reach excess exceeds 1e-4 m (scaled well below meter-scale reach) and dist > 1e-9 m avoids 0/0 normalization.
      if (dist > allowed + 1e-4 && dist > 1e-9) {
        const pull: number = (dist - allowed) / dist;
        shiftX += diff.x * pull;
        shiftY += diff.y * pull;
        shiftZ += diff.z * pull;
        ++excessCount;
      }
    }
    if (excessCount > 0) {
      step[own.first] = shiftX / excessCount;
      step[own.first + 1] = shiftY / excessCount;
      step[own.first + 2] = shiftZ / excessCount;
      changed = true;
    }
  }

  const currentPose: IAutoMovieResolvedPose = changed
    ? movePose(problem, pose, step)
    : pose;
  const afterRootScene = changed ? sweepScene(ground, currentPose, []) : scene;

  // Step 2: Closed-form 2-link analytical IK warm-start (planar or spherical+hinge).
  const ikStep: Float64Array = new Float64Array(freedoms.length);
  let ikChanged: boolean = false;
  for (const [bodyPlace, targets] of targetsByBody) {
    const own: IPoseProblem.IBody = bodies[bodyPlace]!;
    const swept = afterRootScene.placing.links[own.body];
    const bodyPose = currentPose.bodies.find((one) => one.body === own.body);
    if (!swept || !bodyPose) continue;
    for (const { end, frame, world } of targets) {
      if (
        solveTwoLinkChain(
          own,
          freedoms,
          end,
          frame,
          world,
          swept.frames,
          bodyPose.values,
          ikStep,
        )
      )
        ikChanged = true;
    }
  }
  if (!changed && !ikChanged) return null;
  return ikChanged ? movePose(problem, currentPose, ikStep) : currentPose;
}

interface IChainTarget {
  readonly end: number;
  readonly frame: IAutoMovieResolvedFrameFixed;
  readonly world: Vector;
}

/**
 * Solve a single 2-segment chain analytically using law of cosines + softmin reach ceiling.
 * Classifies the chain strictly from joint axes and segment offsets (zero joint names).
 */
function solveTwoLinkChain(
  own: IPoseProblem.IBody,
  freedoms: readonly IPoseProblem.IFreedom[],
  endIndex: number,
  frame: IAutoMovieResolvedFrameFixed,
  targetWorld: Vector,
  frames: Float64Array,
  values: Float64Array,
  outStep: Float64Array,
): boolean {
  const { rig, columns } = own;
  const end = rig.ends[endIndex]!;
  if (end.links.length < 2) return false;
  const hingeLink: number = end.bend >= 0 ? end.bend : end.links[1]!;
  if (!end.links.includes(hingeLink)) return false;
  const hingeInfo = rig.links[hingeLink]!;
  const upperLink: number =
    hingeInfo.parent >= 0 ? hingeInfo.parent : end.links[0]!;
  if (hingeLink <= upperLink || upperLink < 0) return false;

  const hingeJoint: IAutoMovieRigJoint = rig.rig.joints![hingeInfo.joint]!;
  if (hingeJoint.motion.type !== "axes") return false;

  const upperInfo = rig.links[upperLink]!;
  const upperJoint: IAutoMovieRigJoint | undefined =
    upperInfo.joint >= 0 ? rig.rig.joints![upperInfo.joint] : undefined;
  const isBallUpper: boolean =
    upperJoint !== undefined &&
    upperJoint.motion.type === "ball" &&
    upperInfo.parent >= 0;

  if (isBallUpper) {
    // For multi-link chains rooted at a spherical ball joint (e.g., girdle/spine ancestors
    // and a distal wrist/ankle end-effector), require an explicit bend hinge whose parent
    // lies in `end.links` so the 2-segment ball+hinge pair is unambiguous while holding
    // distal joints fixed during analytical warm-start.
    if (end.links.length > 2 && (end.bend < 0 || !end.links.includes(upperLink)))
      return false;
  } else {
    // Restrict planar non-ball closed-form 2-link analytical IK strictly to 2-link chains
    // with no unmodelled intermediate or distal movable joints (e.g., distal bucket/pastern hinge).
    if (end.links.length !== 2) return false;
    for (
      let link: number = frame.link;
      link > hingeLink;
      link = rig.links[link]!.parent
    ) {
      const info = rig.links[link]!;
      for (let offset: number = 0; offset < info.count; ++offset)
        if (columns[info.first + offset]! >= 0) return false;
    }
  }

  const upperWorld = frameOfLink(frames, upperLink);
  const hingeWorld = frameOfLink(frames, hingeLink);
  const siteWorld = frameOfLink(frames, frame.link);
  const sitePos: Vector = V.add(
    siteWorld.position,
    Q.rotateVector(siteWorld.rotation, frame.transform.position),
  );
  const upperVec: Vector = V.subtract(hingeWorld.position, upperWorld.position);
  const lowerVec: Vector = V.subtract(sitePos, hingeWorld.position);
  const l1: number = V.length(upperVec);
  const l2: number = V.length(lowerVec);
  // Skip degenerate zero-length links (< 1e-5 m) where law-of-cosines division 2*l1*l2 loses significance.
  if (!(l1 > 1e-5) || !(l2 > 1e-5)) return false;

  // Select the unknown, unstated turn axis on `hingeLink` with greatest bending leverage on `lowerVec` (dimensionless 1e-4 * l2 minimum cross-product arm).
  let hingeCoord: number = -1;
  let hingeUnknown: number = -1;
  let hingeAxisWorld: Vector = ORIGIN;
  let bestLeverage: number = 1e-4 * l2;
  let axisRot: IAutoMovieQuaternion = Q.multiply(
    frameOfLink(frames, hingeInfo.parent).rotation,
    hingeJoint.frame.rotation,
  );
  for (let axisIndex: number = 0; axisIndex < hingeJoint.motion.axes.length; ++axisIndex) {
    const axisSpec = hingeJoint.motion.axes[axisIndex]!;
    const coord: number = hingeInfo.first + axisIndex;
    const unknown: number = columns[coord]!;
    if (axisSpec.motion === "turn") {
      const worldAxis: Vector = Q.rotateVector(axisRot, axisSpec.direction);
      if (unknown >= 0 && freedoms[unknown]!.habit) {
        const leverage: number = V.length(V.cross(worldAxis, lowerVec));
        if (leverage > bestLeverage) {
          bestLeverage = leverage;
          hingeCoord = coord;
          hingeUnknown = unknown;
          hingeAxisWorld = worldAxis;
        }
      }
      axisRot = Q.multiply(
        axisRot,
        Q.fromAxisAngleVector(
          V.scale(axisSpec.direction, values[coord]! * RAD_PER_DEG),
        ),
      );
    }
  }
  if (hingeCoord < 0 || hingeUnknown < 0) return false;

  const toTarget: Vector = V.subtract(targetWorld, upperWorld.position);
  const rawDist: number = V.length(toTarget);
  const maxReach: number = l1 + l2;
  // For a 1-DOF planar upper hinge, skip analytical 2-link IK when an unknown ancestor joint moves the plane
  // or when the target lies significantly out of the hinge plane (otherwise law-of-cosines inflates targetDist).
  if (
    upperJoint !== undefined &&
    upperJoint.motion.type === "axes" &&
    upperJoint.motion.axes.length === 1 &&
    upperJoint.motion.axes[0]!.motion === "turn"
  ) {
    for (
      let anc: number = upperInfo.parent;
      anc > 0;
      anc = rig.links[anc]!.parent
    ) {
      const ancInfo = rig.links[anc]!;
      for (let offset: number = 0; offset < ancInfo.count; ++offset)
        if (columns[ancInfo.first + offset]! >= 0) return false;
    }
    const planeAxis: Vector = Q.rotateVector(
      upperWorld.rotation,
      upperJoint.motion.axes[0]!.direction,
    );
    const curPlaneOffset: number = V.dot(V.add(upperVec, lowerVec), planeAxis);
    const targetPlaneOffset: number = V.dot(toTarget, planeAxis);
    // Dimensionless 0.1 * maxReach out-of-plane cutoff guards planar projection against 3D targets.
    if (Math.abs(targetPlaneOffset - curPlaneOffset) > 0.1 * maxReach)
      return false;
  }
  // Dimensionless 1e-4 * maxReach inner singularity buffer keeps law-of-cosines argument strictly inside (-1, 1).
  const minReach: number = Math.abs(l1 - l2) + 1e-4 * maxReach;
  const targetDist: number = Math.max(
    minReach,
    softminReach(rawDist, maxReach),
  );
  const curDist: number = V.length(V.subtract(sitePos, upperWorld.position));
  // Skip warm-start when site is already within 1e-3 m of target and radial distance within 1e-4 m (final Newton solver closes residual to declared tolerance).
  if (
    Math.abs(targetDist - curDist) < 1e-4 &&
    V.distance(sitePos, targetWorld) < 1e-3
  )
    return false;

  // Compute current interior hinge angle and target interior hinge angle by law of cosines.
  const cosTarget: number = Math.min(
    1,
    Math.max(-1, (l1 * l1 + l2 * l2 - targetDist * targetDist) / (2 * l1 * l2)),
  );
  const targetInterior: number = M.acos(cosTarget);
  const uDir: Vector = V.scale(upperVec, -1 / l1);
  const lDir: Vector = V.scale(lowerVec, 1 / l2);
  const cosCur: number = Math.min(1, Math.max(-1, V.dot(uDir, lDir)));
  const curInterior: number = M.acos(cosCur);

  // Determine whether positive rotation about hingeAxis increases or decreases interior angle.
  const dLower: Vector = V.cross(hingeAxisWorld, lowerVec);
  const curEndVec: Vector = V.add(upperVec, lowerVec);
  const dDistSq: number = 2 * V.dot(curEndVec, dLower);
  const room = Room.roomOf(rig, hingeCoord, values);
  const curDeg: number = values[hingeCoord]!;
  // Choose sign: if |dDistSq| <= 1e-9 * maxReach^2 (dimensionless squared-distance derivative floor at straight singularity), bias toward midpoint of joint range.
  const bendDeltaRad: number = curInterior - targetInterior;
  let deltaRad: number;
  if (Math.abs(dDistSq) > 1e-9 * maxReach * maxReach) {
    // Increasing distance means increasing interior angle; positive dDistSq means +theta opens angle.
    const sign: number = dDistSq > 0 ? -1 : 1;
    deltaRad = sign * bendDeltaRad;
  } else {
    const midDeg: number =
      Math.abs(room.least) < Infinity && Math.abs(room.most) < Infinity
        ? 0.5 * (room.least + room.most)
        : curDeg;
    const sign: number = midDeg >= curDeg ? 1 : -1;
    deltaRad = sign * Math.abs(bendDeltaRad);
  }
  const desiredDeg: number = Math.min(
    room.most,
    Math.max(room.least, curDeg + deltaRad * DEG_PER_RAD),
  );
  const appliedHingeRad: number = (desiredDeg - curDeg) / DEG_PER_RAD;
  outStep[hingeUnknown] = appliedHingeRad;

  let movedRoot: boolean = false;
  const hingeTurn: IAutoMovieQuaternion = Q.fromAxisAngleVector(
    V.scale(hingeAxisWorld, appliedHingeRad),
  );
  const newEndVec: Vector = V.add(
    upperVec,
    Q.rotateVector(hingeTurn, lowerVec),
  );

  // Align the upper segment toward the target for either a planar 1-DOF hinge or a spherical ball joint.
  if (
    upperInfo.count === 1 &&
    upperJoint !== undefined &&
    upperJoint.motion.type === "axes" &&
    upperJoint.motion.axes.length === 1 &&
    upperJoint.motion.axes[0]!.motion === "turn"
  ) {
    const rootCoord: number = upperInfo.first;
    const rootUnknown: number = columns[rootCoord]!;
    if (rootUnknown >= 0 && freedoms[rootUnknown]!.habit) {
      const rootAxisWorld: Vector = Q.rotateVector(
        upperWorld.rotation,
        upperJoint.motion.axes[0]!.direction,
      );
      if (Math.abs(V.dot(rootAxisWorld, hingeAxisWorld)) >= PARALLEL_DOT) {
        const projA: Vector = V.subtract(
          newEndVec,
          V.scale(rootAxisWorld, V.dot(newEndVec, rootAxisWorld)),
        );
        const projB: Vector = V.subtract(
          toTarget,
          V.scale(rootAxisWorld, V.dot(toTarget, rootAxisWorld)),
        );
        const lenA: number = V.length(projA);
        const lenB: number = V.length(projB);
        // Require projected vectors > 1e-6 m before dividing for atan2 alignment.
        if (lenA > 1e-6 && lenB > 1e-6) {
          const aUnit: Vector = V.scale(projA, 1 / lenA);
          const bUnit: Vector = V.scale(projB, 1 / lenB);
          const rootAngleRad: number = M.atan2(
            V.dot(rootAxisWorld, V.cross(aUnit, bUnit)),
            V.dot(aUnit, bUnit),
          );
          const rootRoom = Room.roomOf(rig, rootCoord, values);
          const rootCurDeg: number = values[rootCoord]!;
          const rootDesiredDeg: number = Math.min(
            rootRoom.most,
            Math.max(rootRoom.least, rootCurDeg + rootAngleRad * DEG_PER_RAD),
          );
          const rootStep: number = (rootDesiredDeg - rootCurDeg) / DEG_PER_RAD;
          // 1e-5 rad (~0.0006 deg) minimum warm-start movement threshold to report a change.
          outStep[rootUnknown] = rootStep;
          movedRoot = Math.abs(rootStep) > 1e-5;
        }
      }
    }
  } else if (
    upperJoint !== undefined &&
    upperJoint.motion.type === "ball" &&
    upperInfo.parent >= 0
  ) {
    const xCoord: number = upperInfo.first;
    const yCoord: number = upperInfo.first + 1;
    const twistCoord: number = upperInfo.first + 2;
    const xUnknown: number = columns[xCoord]!;
    const yUnknown: number = columns[yCoord]!;
    const twistUnknown: number = columns[twistCoord]!;
    if (
      xUnknown >= 0 &&
      yUnknown >= 0 &&
      freedoms[xUnknown]!.habit &&
      freedoms[yUnknown]!.habit
    ) {
      const lenA: number = V.length(newEndVec);
      const lenB: number = V.length(toTarget);
      // Require segment and target vectors > 1e-6 m before unit-direction normalization.
      if (lenA > 1e-6 && lenB > 1e-6) {
        const dirA: Vector = V.scale(newEndVec, 1 / lenA);
        const dirB: Vector = V.scale(toTarget, 1 / lenB);
        const dot: number = Math.min(1, Math.max(-1, V.dot(dirA, dirB)));
        const cross: Vector = V.cross(dirA, dirB);
        const crossLen: number = V.length(cross);
        let deltaWorld: IAutoMovieQuaternion = IDENTITY;
        // Dimensionless sine floor (1e-9 rad) separating general axis-angle rotation from collinear/antiparallel case.
        if (crossLen > 1e-9) {
          deltaWorld = Q.fromAxisAngleVector(
            V.scale(cross, M.atan2(crossLen, dot) / crossLen),
          );
        } else if (dot < 0) {
          const perp: Vector = V.subtract(
            hingeAxisWorld,
            V.scale(dirA, V.dot(hingeAxisWorld, dirA)),
          );
          const perpLen: number = V.length(perp);
          // Dimensionless unit-vector perpendicularity floor (1e-6) for 180-deg flip axis normalization.
          if (perpLen > 1e-6)
            deltaWorld = Q.fromAxisAngleVector(V.scale(perp, Math.PI / perpLen));
        }
        const parentRot: IAutoMovieQuaternion = frameOfLink(
          frames,
          upperInfo.parent,
        ).rotation;
        const baseRot: IAutoMovieQuaternion = Q.multiply(
          parentRot,
          upperJoint.frame.rotation,
        );
        let localRot: IAutoMovieQuaternion = Q.normalize(
          Q.multiply(
            { x: -baseRot.x, y: -baseRot.y, z: -baseRot.z, w: baseRot.w },
            Q.multiply(deltaWorld, upperWorld.rotation),
          ),
        );
        if (localRot.w < 0)
          localRot = {
            x: -localRot.x,
            y: -localRot.y,
            z: -localRot.z,
            w: -localRot.w,
          };
        const ball: IAutoMovieRigJointBall = upperJoint.motion;
        const { axis, side } = ball;
        const across: Vector = V.cross(axis, side);
        const proj: number = V.dot(
          { x: localRot.x, y: localRot.y, z: localRot.z },
          axis,
        );
        const tLen: number = Math.sqrt(proj * proj + localRot.w * localRot.w);
        // Dimensionless swing-twist quaternion normalization floor (1e-9) guarding degenerate 180-deg twist.
        let twistQuat: IAutoMovieQuaternion =
          tLen > 1e-9
            ? {
                x: (axis.x * proj) / tLen,
                y: (axis.y * proj) / tLen,
                z: (axis.z * proj) / tLen,
                w: localRot.w / tLen,
              }
            : IDENTITY;
        if (twistQuat.w < 0)
          twistQuat = {
            x: -twistQuat.x,
            y: -twistQuat.y,
            z: -twistQuat.z,
            w: -twistQuat.w,
          };
        let swingQuat: IAutoMovieQuaternion = Q.multiply(
          localRot,
          { x: -twistQuat.x, y: -twistQuat.y, z: -twistQuat.z, w: twistQuat.w },
        );
        if (swingQuat.w < 0)
          swingQuat = {
            x: -swingQuat.x,
            y: -swingQuat.y,
            z: -swingQuat.z,
            w: -swingQuat.w,
          };
        const swingPart: Vector = {
          x: swingQuat.x,
          y: swingQuat.y,
          z: swingQuat.z,
        };
        const sinHalf: number = V.length(swingPart);
        // Dimensionless half-angle sine floor (1e-9 rad) avoiding 0/0 in quaternion logarithm.
        const swingVec: Vector =
          sinHalf > 1e-9
            ? V.scale(swingPart, (2 * M.atan2(sinHalf, swingQuat.w)) / sinHalf)
            : ORIGIN;
        const roomX = Room.roomOf(rig, xCoord, values);
        const roomY = Room.roomOf(rig, yCoord, values);
        let newXDeg: number = Math.min(
          roomX.most,
          Math.max(roomX.least, V.dot(swingVec, side) * DEG_PER_RAD),
        );
        let newYDeg: number = Math.min(
          roomY.most,
          Math.max(roomY.least, V.dot(swingVec, across) * DEG_PER_RAD),
        );
        const swingBounds: Room.ISwingBounds = { x: roomX, y: roomY };
        for (let pass: number = 0; pass < 2; ++pass) {
          const at = Room.swingOf(ball, swingBounds, newXDeg, newYDeg);
          if (!(at.share > 1)) break;
          newXDeg /= at.share;
          newYDeg /= at.share;
        }
        const xStep: number = (newXDeg - values[xCoord]!) / DEG_PER_RAD;
        const yStep: number = (newYDeg - values[yCoord]!) / DEG_PER_RAD;
        outStep[xUnknown] = xStep;
        outStep[yUnknown] = yStep;
        // 1e-5 rad (~0.0006 deg) minimum angular step threshold to report a warm-start move.
        movedRoot = Math.abs(xStep) > 1e-5 || Math.abs(yStep) > 1e-5;
        if (twistUnknown >= 0 && freedoms[twistUnknown]!.habit) {
          const twistRad: number =
            2 *
            M.atan2(
              V.dot({ x: twistQuat.x, y: twistQuat.y, z: twistQuat.z }, axis),
              twistQuat.w,
            );
          const roomT = Room.roomOf(rig, twistCoord, values);
          const newTwistDeg: number = Math.min(
            roomT.most,
            Math.max(roomT.least, twistRad * DEG_PER_RAD),
          );
          const tStep: number = (newTwistDeg - values[twistCoord]!) / DEG_PER_RAD;
          outStep[twistUnknown] = tStep;
          // 1e-5 rad minimum twist step threshold.
          if (Math.abs(tStep) > 1e-5) movedRoot = true;
        }
      }
    }
  }
  // 1e-5 rad minimum hinge step threshold.
  return Math.abs(appliedHingeRad) > 1e-5 || movedRoot;
}
