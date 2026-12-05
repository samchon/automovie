import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A posture carried rigidly by a frame that moved: every world point of it (the
 * root and each limb goal that is not attached to a bone) goes where the
 * frame's motion from `origin` to its place at the time asked takes it, and the
 * heading turns with the frame. A seated rider on a car and a person on
 * another's back are carried this way.
 * Parameter origin: The carrying frame when the posture was keyed.
 * Returns: The stage of the posture when the frame was at `origin`, which gives
 * the reader of the carried posture from the carrying frame at the time
 * asked.
 */
export function prepareCarryHumanPosture(
  origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (
  frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
) => IAutoMovieMotionHumanPosture {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    origin.rotation,
  );
  const faced: number = heading(origin.rotation);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): ((
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
  ) => IAutoMovieMotionHumanPosture) => {
    const root: ReturnType<typeof prepareCarried> = prepareCarried(
      posture.root,
      origin,
    );
    const goals: readonly IGoal[] = LIMBS.flatMap(
      (limb: AutoMovieHumanLimb): IGoal[] => {
        const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[limb];
        if (goal === undefined) return [];
        return goal.on !== undefined
          ? [{ limb, carry: (): IAutoMovieHumanLimbGoal => goal }]
          : [{ limb, carry: prepareGoal(goal, origin) }];
      },
    );
    return (
      frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    ): IAutoMovieMotionHumanPosture => {
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        inverse,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const { limb, carry } of goals) limbs[limb] = carry(frame, turn);
      return {
        ...posture,
        root: root(frame, turn),
        yaw: posture.yaw + heading(frame.rotation) - faced,
        limbs,
      };
    };
  };
}

/**
 * A world point carried by the frame.
 * Parameter point: The point when the frame was at `origin`.
 * Parameter origin: The carrying frame then.
 * Returns: The reader of the point from the frame and its turn since.
 */
function prepareCarried(
  point: IAutoMovieVector3,
  origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
): (
  frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
  turn: IAutoMovieQuaternion,
) => IAutoMovieVector3 {
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    origin.position,
  );
  return (
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(turn, offset),
    );
}

/**
 * A world goal carried by the frame.
 * Parameter goal: The goal when the frame was at `origin`.
 * Parameter origin: The carrying frame then.
 * Returns: The reader of the goal from the frame and its turn since.
 */
function prepareGoal(
  goal: IAutoMovieHumanLimbGoal,
  origin: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
): IGoal["carry"] {
  const point: ReturnType<typeof prepareCarried> = prepareCarried(
    goal.point,
    origin,
  );
  const bend: ReturnType<typeof prepareCarried> = prepareCarried(
    goal.bend,
    origin,
  );
  return (
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    turn: IAutoMovieQuaternion,
  ): IAutoMovieHumanLimbGoal => ({
    ...goal,
    point: point(frame, turn),
    bend: bend(frame, turn),
    ...(goal.rotation === undefined
      ? {}
      : {
          rotation: AutoMovieEngineQuaternion.multiply(turn, goal.rotation),
        }),
  });
}

/**
 * A rotation's heading, degrees.
 */
function heading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
}

/**
 * The limbs, in the order their goals are carried.
 */
const LIMBS: readonly AutoMovieHumanLimb[] = [
  "leftLeg",
  "rightLeg",
  "leftArm",
  "rightArm",
];

/**
 * A limb's goal as the frame carries it.
 */
interface IGoal {
  limb: AutoMovieHumanLimb;
  carry: (
    frame: IAutoMovieMotionHumanCarryHumanPosture.IFrame,
    turn: IAutoMovieQuaternion,
  ) => IAutoMovieHumanLimbGoal;
}
