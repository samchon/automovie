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
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IHumanForceExchangeAnswer } from "./IHumanForceExchangeAnswer";
import type { IHumanForceExchangeSwing } from "../../internal/force-exchange/IHumanForceExchangeSwing";
import type { IHumanForceExchangeSwingState } from "../../internal/force-exchange/IHumanForceExchangeSwingState";
import type { IHumanForceExchangeThrow } from "./IHumanForceExchangeThrow";
import { prepareHumanForceExchangeSite } from "../../internal/force-exchange/prepareHumanForceExchangeSite";
import { prepareHumanForceExchangeSwing } from "../../internal/force-exchange/prepareHumanForceExchangeSwing";

/*
 * A drawn body's throw over a thrower's fulcrum from its break.
 *
 * Refuses with `participant` on `fulcrum` when the thrower is not placed at
 * the break, and with `parameter` on `outcome` when the swing stops before
 * the vertical.
 */
export function prepareHumanForceExchangeThrown(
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
  const frozen: IAutoMovieMotionHumanPosture = prepareHumanForceExchangeFrozen(
    body,
  )(answered.move(context.entry.posture, broken));
  const point: IAutoMovieVector3 = prepareHumanForceExchangeSite(thrower.body, {
    type: "region",
    region: props.fulcrum,
  })(thrower.prepareBones()(context.offset + broken));

  // The swing's plane holds the vertical and the pull; its axis turns the
  // vertical toward the pull.
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, direction);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const shape: IAutoMovieResolvedBones = read(resolve(frozen).pose);
  const centre: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model)(
      shape,
    );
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
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumInertia(model)(
      shape,
    );
  const about: number = [0, 1, 2].reduce(
    (s: number, i: number): number =>
      s +
      [0, 1, 2].reduce(
        (row: number, j: number): number =>
          row + component(axis, i) * tensor[i]![j]! * component(axis, j),
        0,
      ),
    0,
  );
  const rate0: number =
    (answered.speed * AutoMovieEngineVector3.dot(direction, tangent)) / radius;
  const swing: IHumanForceExchangeSwing | null = prepareHumanForceExchangeSwing({
    mass: model.mass,
    inertia: about,
    radius,
    angle: start,
    rate: rate0,
    // A horizontal pull at the grips turns the body about the fulcrum by its
    // force times the grips' height above it.
    torque: answered.force * (answered.grip - point.y),
    end: answered.span - (broken - answered.onset),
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
  const turnAt: (angle: number) => IAutoMovieQuaternion = prepareTurnAt(
    axis,
    start,
  );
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
  const path: (flown: number) => IAutoMovieVector3 = preparePath(
    from,
    velocity,
    g,
  );
  const heading: IAutoMovieQuaternion = humanPostureHeading(frozen);
  const inverse: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(heading);
  const local: IAutoMovieResolvedBones = read(
    resolve({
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
  // A history the engine cannot hold fixed over the window is read once at its
  // start, the body being rigid.
  const fixed: IAutoMovieIntegrateAirborneRotation.IHistory | undefined =
    AutoMovieEngineMotionAirborneRotation.prepareFixed(
      model,
      body.skeleton,
      local,
      { start: 0, end },
    );
  const rigid: IAutoMovieIntegrateAirborneRotation.IInstant | undefined =
    fixed === undefined
      ? AutoMovieEngineMotionAirborneRotation.prepareHistory(
          model,
          (): IAutoMovieResolvedBones => local,
        )(0)
      : undefined;
  const flight: IAutoMovieIntegrateAirborneRotation.IFlight =
    AutoMovieEngineMotionAirborneRotation.prepareIntegrate({
      history:
        fixed ?? ((): IAutoMovieIntegrateAirborneRotation.IInstant => rigid!),
      start: 0,
      end,
      q0: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(turned, heading),
      ),
      momentum,
    });
  const turnIn: (flown: number) => IAutoMovieQuaternion = prepareTurnIn(
    flight,
    inverse,
  );

  // The landing: the first step at which the lowest joint reaches the floor.
  const offsets: IAutoMovieVector3[] = shape.flatMap(
    (bone: IAutoMovieResolvedBone | undefined): IAutoMovieVector3[] =>
      bone === undefined
        ? []
        : [AutoMovieEngineVector3.subtract(bone.worldPosition, centre)],
  );
  const lowest: (flown: number) => number = prepareLowest(
    offsets,
    path,
    turnIn,
  );
  let land: number = fall;
  for (
    let flown: number = 0;
    flown <= fall;
    flown += AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep()
  )
    if (lowest(flown) <= 0) {
      land = flown;
      break;
    }
  const flownMost: number = land;
  return {
    release: swing.release,
    land: swing.release + land,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      if (t < swing.release)
        return {
          ...frozen,
          rotation: {
            about: point,
            turn: turnAt(swing.sample(Math.max(0, t)).angle),
          },
        };
      const flown: number = Math.min(flownMost, t - swing.release);
      const c: IAutoMovieVector3 = path(flown);
      return {
        ...frozen,
        root: AutoMovieEngineVector3.add(
          frozen.root,
          AutoMovieEngineVector3.subtract(c, centre),
        ),
        rotation: { about: c, turn: turnIn(flown) },
      };
    },
  };
}

/*
 * A posture written by its achieved clinical angles with its limb goals
 * cleared, so it turns as a rigid body.
 */
function prepareHumanForceExchangeFrozen(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const pose = resolve(posture).pose;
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
  };
}

/*
 * The turn of the swing about its axis at an angle from the vertical, radians,
 * from the angle it starts at.
 */
function prepareTurnAt(
  axis: IAutoMovieVector3,
  start: number,
): (angle: number) => IAutoMovieQuaternion {
  const about: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (angle: number): IAutoMovieQuaternion =>
    about(((angle - start) * 180) / Math.PI);
}

/*
 * The centre's parabola by the seconds flown.
 */
function preparePath(
  from: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  g: number,
): (flown: number) => IAutoMovieVector3 {
  return (flown: number): IAutoMovieVector3 => ({
    x: from.x + velocity.x * flown,
    y: from.y + velocity.y * flown - (g * flown * flown) / 2,
    z: from.z + velocity.z * flown,
  });
}

/*
 * The flight's turn from the frozen body's heading by the seconds flown.
 */
function prepareTurnIn(
  flight: IAutoMovieIntegrateAirborneRotation.IFlight,
  inverse: IAutoMovieQuaternion,
): (flown: number) => IAutoMovieQuaternion {
  return (flown: number): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(flight.orientation(flown), inverse),
    );
}

/*
 * The lowest joint's height by the seconds flown.
 */
function prepareLowest(
  offsets: readonly IAutoMovieVector3[],
  path: (flown: number) => IAutoMovieVector3,
  turnIn: (flown: number) => IAutoMovieQuaternion,
): (flown: number) => number {
  return (flown: number): number => {
    const c: IAutoMovieVector3 = path(flown);
    const q: IAutoMovieQuaternion = turnIn(flown);
    let low: number = Number.POSITIVE_INFINITY;
    for (const offset of offsets)
      low = Math.min(
        low,
        c.y + AutoMovieEngineQuaternion.rotateVectorY(q, offset),
      );
    return low;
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
