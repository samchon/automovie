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
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { placeFrame } from "../frame-reading/placeFrame";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseProblem } from "./IPoseProblem";
import { movePose } from "./movePose";
import { softminReach } from "./softminReach";

const ORIGIN: Vector = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const DEG_PER_RAD: number = 180 / Math.PI;
const PARALLEL_DOT: number = 0.99;

/**
 * Compute an analytical warm-start pose for unconstrained chains and movable roots:
 * 1. Smooth multi-limb reach-ceiling root shift via C-infinity `softmin` when targeted chains
 *    exceed their comfortable reach.
 * 2. Closed-form 2-segment analytical IK for independent 2-link chains classified purely from
 *    joint axes and offsets (zero joint-name assumptions).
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

  // Gather world-fixed position targets on unknown bodies' `rig.ends` chains.
  for (const statement of statements) {
    const asks = ground.asks.get(statement);
    if (!asks) continue;
    for (const ask of asks) {
      let frame: IAutoMovieResolvedFrameFixed | null = null;
      let targetWorld: Vector | null = null;
      if (ask.type === "place" && ask.shift && ask.frame.type === "fixed") {
        if (!bodyByStaging.has(ask.frame.body)) continue;
        if (ask.in.type === "fixed" && bodyByStaging.has(ask.in.body)) continue;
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
        const aUnknown: boolean =
          ask.a.type === "fixed" && bodyByStaging.has(ask.a.body);
        const bUnknown: boolean =
          ask.b.type === "fixed" && bodyByStaging.has(ask.b.body);
        if (aUnknown === bUnknown) continue;
        const offset: Vector = {
          x: d0.least,
          y: d1.least,
          z: d2.least,
        };
        if (bUnknown && ask.b.type === "fixed") {
          const placedA = placeFrame(scene.placing, ask.a);
          if (!placedA.success) continue;
          frame = ask.b;
          targetWorld = V.add(
            placedA.value.at.position,
            Q.rotateVector(placedA.value.at.rotation, offset),
          );
        } else if (aUnknown && ask.a.type === "fixed") {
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
      if (!Number.isFinite(maxReach) || !(maxReach > 1e-6)) continue;
      const diff: Vector = V.subtract(world, baseFrame.position);
      const dist: number = V.length(diff);
      if (!Number.isFinite(dist)) continue;
      const allowed: number = softminReach(dist, maxReach);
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
  // Require all chain coordinates to be unknown and unstated (habit === true).
  for (const coord of end.coordinates) {
    const unknown: number = columns[coord]!;
    if (unknown < 0 || !freedoms[unknown]!.habit) return false;
  }
  const rootLink: number = end.links[0]!;
  const hingeLink: number = end.bend >= 0 ? end.bend : end.links[1]!;
  if (hingeLink <= rootLink || !end.links.includes(hingeLink)) return false;

  const hingeInfo = rig.links[hingeLink]!;
  if (hingeInfo.count !== 1) return false;
  const hingeJoint: IAutoMovieRigJoint = rig.rig.joints![hingeInfo.joint]!;
  if (
    hingeJoint.motion.type !== "axes" ||
    hingeJoint.motion.axes.length !== 1 ||
    hingeJoint.motion.axes[0]!.motion !== "turn"
  )
    return false;
  const hingeCoord: number = hingeInfo.first;
  const hingeUnknown: number = columns[hingeCoord]!;
  if (hingeUnknown < 0) return false;

  const rootWorld = frameOfLink(frames, rootLink);
  const hingeWorld = frameOfLink(frames, hingeLink);
  const siteWorld = frameOfLink(frames, frame.link);
  const sitePos: Vector = V.add(
    siteWorld.position,
    Q.rotateVector(siteWorld.rotation, frame.transform.position),
  );
  const upperVec: Vector = V.subtract(hingeWorld.position, rootWorld.position);
  const lowerVec: Vector = V.subtract(sitePos, hingeWorld.position);
  const l1: number = V.length(upperVec);
  const l2: number = V.length(lowerVec);
  if (!(l1 > 1e-5) || !(l2 > 1e-5)) return false;

  const toTarget: Vector = V.subtract(targetWorld, rootWorld.position);
  const rawDist: number = V.length(toTarget);
  const maxReach: number = l1 + l2;
  const minReach: number = Math.abs(l1 - l2) + 1e-4 * maxReach;
  const targetDist: number = Math.max(
    minReach,
    softminReach(rawDist, maxReach),
  );
  const curDist: number = V.length(V.subtract(sitePos, rootWorld.position));
  if (Math.abs(targetDist - curDist) < 1e-4 && V.distance(sitePos, targetWorld) < 1e-3)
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

  const hingeAxisLocal: Vector = hingeJoint.motion.axes[0]!.direction;
  const hingeAxisWorld: Vector = Q.rotateVector(
    hingeWorld.rotation,
    hingeAxisLocal,
  );
  // Determine whether positive rotation about hingeAxis increases or decreases interior angle.
  const dLower: Vector = V.cross(hingeAxisWorld, lowerVec);
  const curEndVec: Vector = V.add(upperVec, lowerVec);
  const dDistSq: number = 2 * V.dot(curEndVec, dLower);
  const room = Room.roomOf(rig, hingeCoord, values);
  const curDeg: number = values[hingeCoord]!;
  // Choose sign: if dDistSq === 0 (straight), bias toward midpoint of joint range.
  const bendDeltaRad: number = curInterior - targetInterior;
  let deltaRad: number;
  if (Math.abs(dDistSq) > 1e-9 * maxReach * maxReach) {
    // Increasing distance means increasing interior angle; positive dDistSq means +theta opens angle.
    const sign: number = dDistSq > 0 ? -1 : 1;
    deltaRad = sign * bendDeltaRad;
  } else {
    const midDeg: number =
      Number.isFinite(room.least) && Number.isFinite(room.most)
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

  // Align the upper segment toward the target if the chain root is a planar 1-DOF hinge parallel to the middle hinge.
  const rootInfo = rig.links[rootLink]!;
  const rootJoint: IAutoMovieRigJoint | undefined =
    rootInfo.joint >= 0 ? rig.rig.joints![rootInfo.joint] : undefined;
  if (
    rootInfo.count === 1 &&
    rootJoint !== undefined &&
    rootJoint.motion.type === "axes" &&
    rootJoint.motion.axes.length === 1 &&
    rootJoint.motion.axes[0]!.motion === "turn"
  ) {
    const rootCoord: number = rootInfo.first;
    const rootUnknown: number = columns[rootCoord]!;
    if (rootUnknown >= 0 && freedoms[rootUnknown]!.habit) {
      const rootAxisWorld: Vector = Q.rotateVector(
        rootWorld.rotation,
        rootJoint.motion.axes[0]!.direction,
      );
      if (Math.abs(V.dot(rootAxisWorld, hingeAxisWorld)) >= PARALLEL_DOT) {
        // Compute site vector after applying hinge rotation.
        const hingeTurn: IAutoMovieQuaternion = Q.fromAxisAngleVector(
          V.scale(hingeAxisWorld, appliedHingeRad),
        );
        const newEndVec: Vector = V.add(
          upperVec,
          Q.rotateVector(hingeTurn, lowerVec),
        );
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
          outStep[rootUnknown] = (rootDesiredDeg - rootCurDeg) / DEG_PER_RAD;
        }
      }
    }
  }
  return Math.abs(appliedHingeRad) > 1e-5 ||
    (rootInfo.count === 1 &&
      columns[rootInfo.first]! >= 0 &&
      Math.abs(outStep[columns[rootInfo.first]!]!) > 1e-5);
}
