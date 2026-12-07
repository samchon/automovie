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

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { PrepareTurnedAfter } from "./PrepareTurnedAfter";

/*
 * The airborne kernel of the gymnastic and jumping laws: a body in flight is a
 * set of joint angles, a heading and a tip, placed where its centre of mass
 * lies on the drag-free parabola its take-off speed gives.
 *
 * A flight posture is written by its joints alone, with no limb goal, so
 * placing it by its centre moves only its root and the centre read from it is
 * the one the film shows; a posture a law wrote with limb goals is first frozen
 * into the joints its own resolution gives. A rigid turn carries either kind,
 * its world goals going round with its root.
 *
 * The physics is the drag-free projectile's closed form, as the jump's flight
 * uses it: the centre rises and falls under gravity alone, so a take-off's
 * vertical speed fixes the flight time to any height, and a body that keeps its
 * shape turns at the constant mean rate of its kept angular momentum, so a
 * turn's angle is that rate times the time. A turn about the centre of mass
 * leaves that point on its parabola.
 */

/**
 * A posture with no roll turned rigidly about a world point: about the
 * vertical by `yaw`, then about the turned body's left axis by `pitch`, so
 * its heading becomes its own plus `yaw` and its tip its own plus `pitch`.
 * The root and every world limb goal (its point, its bend hint and its
 * rotation) go round with it; a goal attached to a bone moves with that bone
 * already and is kept.
 *
 * Prepare rigid turns of one unchanged no-roll posture about one fixed
 * world-metre pivot. The caller keeps the source and its borrowed nested
 * articulation/goals unchanged until it releases the returned reader.
 * Parameter posture: The original unchanged raw posture, with roll zero.
 * Parameter pivot: The unchanged world pivot, metres.
 * Returns: A reader of yaw and pitch increments in degrees, retaining the
 * original turn order and raw-goal policy.
 * When the source has a roll the original turn cannot carry.
 */
export function prepareTurned(
  posture: IAutoMovieMotionHumanPosture,
  pivot: IAutoMovieVector3,
): (yaw: number, pitch: number) => IAutoMovieMotionHumanPosture {
  if (Math.abs(posture.roll) > 1e-9)
    throw new Error("GymnasticsFlight.turned turns a posture with no roll");
  const before: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanPostureHeading(posture),
  );
  const rootOffset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    posture.root,
    pivot,
  );
  function round(
    turn: IAutoMovieQuaternion,
    offset: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(turn, offset),
    );
  }
  function prepareCarried(
    goal: IAutoMovieHumanLimbGoal | undefined,
  ): ((turn: IAutoMovieQuaternion) => IAutoMovieHumanLimbGoal) | undefined {
    if (goal === undefined) return undefined;
    if (goal.on !== undefined) return () => goal;
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      pivot,
    );
    const bend: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.bend,
      pivot,
    );
    const attitude: IAutoMovieHumanLimbGoal["rotation"] = goal.rotation;
    return (turn) => ({
      ...goal,
      point: round(turn, point),
      bend: round(turn, bend),
      ...(attitude === undefined
        ? {}
        : { rotation: AutoMovieEngineQuaternion.multiply(turn, attitude) }),
    });
  }
  const leftArm: ReturnType<typeof prepareCarried> = prepareCarried(
    posture.limbs.leftArm,
  );
  const rightArm: ReturnType<typeof prepareCarried> = prepareCarried(
    posture.limbs.rightArm,
  );
  const leftLeg: ReturnType<typeof prepareCarried> = prepareCarried(
    posture.limbs.leftLeg,
  );
  const rightLeg: ReturnType<typeof prepareCarried> = prepareCarried(
    posture.limbs.rightLeg,
  );
  return (yaw: number, pitch: number): IAutoMovieMotionHumanPosture => {
    const after: Pick<IAutoMovieMotionHumanPosture, PrepareTurnedAfter> = {
      yaw: posture.yaw + yaw,
      pitch: posture.pitch + pitch,
      roll: 0,
    };
    const heading: IAutoMovieQuaternion = humanPostureHeading(after);
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      heading,
      before,
    );
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    if (leftArm !== undefined) limbs.leftArm = leftArm(turn);
    if (rightArm !== undefined) limbs.rightArm = rightArm(turn);
    if (leftLeg !== undefined) limbs.leftLeg = leftLeg(turn);
    if (rightLeg !== undefined) limbs.rightLeg = rightLeg(turn);
    return { ...posture, ...after, root: round(turn, rootOffset), limbs };
  };
}
