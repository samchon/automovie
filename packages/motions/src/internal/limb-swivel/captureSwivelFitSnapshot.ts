import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { captureHumanArmFitInput } from "../arm-targeting/captureHumanArmFitInput";
import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import type { SwivelFitSnapshot } from "./SwivelFitSnapshot";

/**
 * Capture an immutable, root-local SE(3)-invariant snapshot of a posture's
 * limb-fit inputs without AST cloning. Falls back to world-space capture when
 * any goal carries external world-space colliders, freedoms, families, limits,
 * references, or explicit seeds.
 */
export function captureSwivelFitSnapshot(
  posture: IAutoMovieMotionHumanPosture,
): SwivelFitSnapshot {
  if (posture.digits !== undefined && Object.keys(posture.digits).length !== 0)
    return { kind: "fallback", raw: captureHumanArmFitInput(posture) };
  const rawLimbs: IAutoMovieMotionHumanPosture["limbs"] = posture.limbs;
  for (let i: number = 0; i < HUMAN_POSTURE_LIMBS.length; ++i) {
    const goal: IAutoMovieHumanLimbGoal | undefined =
      rawLimbs[HUMAN_POSTURE_LIMBS[i]!];
    if (goal === undefined) continue;
    if (
      (goal.clear !== undefined && goal.clear.length !== 0) ||
      (goal.clearExternal !== undefined && goal.clearExternal.length !== 0) ||
      (goal.rests !== undefined && goal.rests.length !== 0) ||
      goal.clearanceOn !== undefined ||
      goal.family !== undefined ||
      goal.freedom !== undefined ||
      (goal.limits !== undefined && goal.limits.length !== 0) ||
      goal.reference !== undefined ||
      goal.seed !== undefined
    )
      return { kind: "fallback", raw: captureHumanArmFitInput(posture) };
  }

  const turned = turnHumanPosture(posture);
  const rootPos: IAutoMovieVector3 = turned.position;
  const invRootRot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    turned.rotation,
  );
  const turnedLimbs: IAutoMovieMotionHumanPosture["limbs"] = turned.limbs;

  const limbs: (Extract<SwivelFitSnapshot, { kind: "local" }>["limbs"][number])[] =
    new Array(HUMAN_POSTURE_LIMBS.length);
  for (let i: number = 0; i < HUMAN_POSTURE_LIMBS.length; ++i) {
    const goal: IAutoMovieHumanLimbGoal | undefined =
      turnedLimbs[HUMAN_POSTURE_LIMBS[i]!];
    if (goal === undefined) {
      limbs[i] = undefined;
      continue;
    }
    const localSpace: boolean = goal.on !== undefined;
    const p: IAutoMovieVector3 = localSpace
      ? goal.point
      : AutoMovieEngineQuaternion.rotateVector(
          invRootRot,
          AutoMovieEngineVector3.subtract(goal.point, rootPos),
        );
    const b: IAutoMovieVector3 = localSpace
      ? goal.bend
      : AutoMovieEngineQuaternion.rotateVector(
          invRootRot,
          AutoMovieEngineVector3.subtract(goal.bend, rootPos),
        );
    let rx: number = 0;
    let ry: number = 0;
    let rz: number = 0;
    let rw: number = 1;
    const hasRotation: boolean = goal.rotation !== undefined;
    if (hasRotation) {
      const q: IAutoMovieQuaternion = localSpace
        ? goal.rotation!
        : AutoMovieEngineQuaternion.multiply(invRootRot, goal.rotation!);
      const flip: number =
        q.w < 0 ||
        (q.w === 0 &&
          (q.x < 0 || (q.x === 0 && (q.y < 0 || (q.y === 0 && q.z < 0)))))
          ? -1
          : 1;
      rx = q.x * flip;
      ry = q.y * flip;
      rz = q.z * flip;
      rw = q.w * flip;
    }
    const c: IAutoMovieVector3 | undefined = goal.contact;
    limbs[i] = {
      on: goal.on,
      planted: goal.planted,
      reach: goal.reach,
      elbow: goal.elbow,
      bendPlaced: goal.bendPlaced,
      touch: goal.touch,
      clearance: goal.clearance,
      restsOwn: goal.restsOwn === undefined ? undefined : [...goal.restsOwn],
      px: p.x,
      py: p.y,
      pz: p.z,
      bx: b.x,
      by: b.y,
      bz: b.z,
      hasRotation,
      rx,
      ry,
      rz,
      rw,
      hasContact: c !== undefined,
      cx: c?.x ?? 0,
      cy: c?.y ?? 0,
      cz: c?.z ?? 0,
    };
  }

  const jointKeys: string[] = Object.keys(posture.joints);
  const jointValues: Float64Array = new Float64Array(jointKeys.length * 3);
  for (let i: number = 0; i < jointKeys.length; ++i) {
    const tuple = posture.joints[jointKeys[i]! as keyof typeof posture.joints];
    const base: number = i * 3;
    if (tuple !== undefined) {
      jointValues[base] = tuple[0];
      jointValues[base + 1] = tuple[1];
      jointValues[base + 2] = tuple[2];
    } else {
      jointValues[base] = Number.NaN;
    }
  }

  return {
    kind: "local",
    compression: posture.compression,
    jointKeys,
    jointValues,
    limbs,
  };
}
