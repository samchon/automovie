import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionAirborneRotation,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanForceExchangeSwing } from "./humanForceExchangeSwing";
import { humanForceExchangeSite } from "./humanForceExchangeSite";
import type { IHumanForceExchangeSwingState } from "./IHumanForceExchangeSwingState";
import type { IHumanForceExchangeSwing } from "./IHumanForceExchangeSwing";
import type { IHumanForceExchangeAnswer } from "./IHumanForceExchangeAnswer";
import type { IHumanForceExchangeThrow } from "./IHumanForceExchangeThrow";

/*
 * A posture written by its achieved clinical angles with its limb goals
 * cleared, so it turns as a rigid body.
 */
function humanForceExchangeFrozen(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const pose = resolveHumanPosture(body, posture).pose;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints as readonly IAutoMovieJointPose[])
    // A joint the pose leaves unset stands at clinical zero, as the
    // resolver itself reads it.
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return { ...posture, joints, limbs: {} };
}

/*
 * A drawn body's throw over a thrower's fulcrum from its break.
 *
 * Refuses with `participant` on `fulcrum` when the thrower is not placed at
 * the break, and with `parameter` on `outcome` when the swing stops before
 * the vertical.
 */
export function humanForceExchangeThrown(
  context: IAutoMovieMotionHumanActionContext,
  answered: IHumanForceExchangeAnswer,
  props: IAutoMovieMotionHumanForce.IFulcrum,
): IHumanForceExchangeThrow {
  const body: IAutoMovieMotionHumanBody = context.body;
  const model: IAutoMovieResolveCenterOfMass.IModel = answered.stance.model;
  const direction: IAutoMovieVector3 = answered.direction;
  const broken: number = answered.broken;
  const thrower: IAutoMovieMotionHumanPerformerReader = context.performer(
    props.by,
  );
  const frozen: IAutoMovieMotionHumanPosture = humanForceExchangeFrozen(
    body,
    answered.move(context.entry.posture, broken),
  );
  const point: IAutoMovieVector3 = humanForceExchangeSite(
    thrower.body,
    thrower.bones(context.start + broken),
    { type: "region", region: props.fulcrum },
  );

  // The swing's plane holds the vertical and the pull; its axis turns the
  // vertical toward the pull.
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, direction);
  const shape: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, frozen).pose,
  );
  const centre: IAutoMovieVector3 =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(model, shape);
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(centre, point);
  const radius: number = Math.hypot(
    AutoMovieEngineVector3.dot(r, direction),
    AutoMovieEngineVector3.dot(r, up),
  );
  const start: number = Math.atan2(
    AutoMovieEngineVector3.dot(r, direction),
    AutoMovieEngineVector3.dot(r, up),
  );
  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(direction, Math.cos(start)),
    AutoMovieEngineVector3.scale(up, -Math.sin(start)),
  );
  const tensor: number[][] =
    AutoMovieEngineKinematics.resolveAutoMovieMomentumInertia(model, shape);
  const about: number = [0, 1, 2].reduce(
    (s: number, i: number): number =>
      s +
      [0, 1, 2].reduce(
        (t: number, j: number): number =>
          t + component(axis, i) * tensor[i]![j]! * component(axis, j),
        0,
      ),
    0,
  );
  const rate0: number =
    (answered.speed * AutoMovieEngineVector3.dot(direction, tangent)) / radius;
  const swing: IHumanForceExchangeSwing | null = humanForceExchangeSwing({
    mass: model.mass,
    inertia: about,
    radius,
    angle: start,
    rate: rate0,
    // A horizontal pull at the grips turns the body about the fulcrum by its
    // force times the grips' height above it.
    torque: answered.force * (answered.grip - point.y),
    until: answered.span - (broken - answered.onset),
  });
  if (swing === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: "drawn",
      feasible: null,
      reason: `the momentum the pull left does not carry the body over ${props.by}'s ${props.fulcrum}: at the break the centre stands ${(centre.y - point.y).toFixed(3)} m above the fulcrum and ${AutoMovieEngineVector3.dot(r, direction).toFixed(3)} m along the pull, ${((start * 180) / Math.PI).toFixed(1)} degrees from its vertical, turning at ${rate0.toFixed(3)} rad/s`,
      fix: "pull harder, or bring the fulcrum under the body's centre",
    });
  function turnAt(angle: number): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.fromAxisAngle(
      axis,
      ((angle - start) * 180) / Math.PI,
    );
  }
  const state: IHumanForceExchangeSwingState = swing.sample(swing.release);
  const turned: IAutoMovieQuaternion = turnAt(state.angle);
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    point,
    AutoMovieEngineQuaternion.rotateVector(turned, r),
  );
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.cross(
      axis,
      AutoMovieEngineQuaternion.rotateVector(turned, r),
    ),
    state.rate,
  );
  const g: number = AutoMovieEngineGravity.STANDARD;

  // The flight lasts at most until the centre itself reaches the floor.
  const fall: number =
    (velocity.y + Math.sqrt(velocity.y * velocity.y + 2 * g * from.y)) / g;
  function path(tau: number): IAutoMovieVector3 {
    return {
      x: from.x + velocity.x * tau,
      y: from.y + velocity.y * tau - (g * tau * tau) / 2,
      z: from.z + velocity.z * tau,
    };
  }
  const heading: IAutoMovieQuaternion = humanPostureHeading(frozen);
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(heading);
  const local: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, {
      ...frozen,
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
    }).pose,
  );
  const momentum: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineQuaternion.rotateVector(turned, apply(tensor, axis)),
    state.rate,
  );

  // The rigid flight holds this geometry, every history read on the same
  // resolved bone frames.
  const end: number = Math.max(
    fall,
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
  );
  // A history the engine cannot cache over the window is read once at its
  // start, the body being rigid.
  const fixed:
    | AutoMovieEngineMotionAirborneRotation.ICachedHistory
    | undefined = AutoMovieEngineMotionAirborneRotation.fixed(
    model,
    body.skeleton,
    local,
    {
      from: 0,
      to: end,
    },
  );
  let rigid: IAutoMovieIntegrateAirborneRotation.IInstant | undefined;
  if (fixed === undefined) {
    const history: AutoMovieEngineMotionAirborneRotation.ICachedHistory =
      AutoMovieEngineMotionAirborneRotation.history(model, () => local);
    try {
      rigid = history(0);
    } finally {
      history.clear();
    }
  }
  let flight: IAutoMovieIntegrateAirborneRotation.IFlight;
  try {
    flight = AutoMovieEngineMotionAirborneRotation.integrate({
      history:
        fixed ?? ((): IAutoMovieIntegrateAirborneRotation.IInstant => rigid!),
      t0: 0,
      t1: end,
      q0: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(turned, heading),
      ),
      momentum,
    });
  } finally {
    fixed?.clear();
  }
  function turnIn(tau: number): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(flight.orientation(tau), inverse),
    );
  }

  // The landing: the first step at which the lowest joint reaches the floor.
  const offsets: IAutoMovieVector3[] = shape.flatMap(
    (bone: IAutoMovieResolvedBone | undefined): IAutoMovieVector3[] =>
      bone === undefined
        ? []
        : [AutoMovieEngineVector3.subtract(bone.worldPosition, centre)],
  );
  function lowest(tau: number): number {
    const c: IAutoMovieVector3 = path(tau);
    const q: IAutoMovieQuaternion = turnIn(tau);
    let low: number = Number.POSITIVE_INFINITY;
    for (const offset of offsets)
      low = Math.min(
        low,
        c.y + AutoMovieEngineQuaternion.rotateVectorY(q, offset),
      );
    return low;
  }
  let land: number = fall;
  for (
    let tau: number = 0;
    tau <= fall;
    tau += AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep()
  )
    if (lowest(tau) <= 0) {
      land = tau;
      break;
    }
  return {
    release: swing.release,
    land: swing.release + land,
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      if (seconds <= swing.release)
        return {
          ...frozen,
          rotation: {
            about: point,
            turn: turnAt(swing.sample(Math.max(0, seconds)).angle),
          },
        };
      const tau: number = Math.min(land, seconds - swing.release);
      const c: IAutoMovieVector3 = path(tau);
      return {
        ...frozen,
        root: AutoMovieEngineVector3.add(
          frozen.root,
          AutoMovieEngineVector3.subtract(c, centre),
        ),
        rotation: { about: c, turn: turnIn(tau) },
      };
    },
  };
}

/*
 * A vector's component by index.
 */
function component(v: IAutoMovieVector3, i: number): number {
  return i === 0 ? v.x : i === 1 ? v.y : v.z;
}

/*
 * A 3x3 tensor applied to a vector.
 */
function apply(tensor: number[][], v: IAutoMovieVector3): IAutoMovieVector3 {
  return {
    x: tensor[0]![0]! * v.x + tensor[0]![1]! * v.y + tensor[0]![2]! * v.z,
    y: tensor[1]![0]! * v.x + tensor[1]![1]! * v.y + tensor[1]![2]! * v.z,
    z: tensor[2]![0]! * v.x + tensor[2]![1]! * v.y + tensor[2]![2]! * v.z,
  };
}
