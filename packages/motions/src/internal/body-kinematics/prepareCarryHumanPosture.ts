import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanCarryHumanPosture,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IGoal } from "./prepare-carry-human-posture/IGoal";
import { LIMBS } from "./prepare-carry-human-posture/LIMBS";
import { heading } from "./prepare-carry-human-posture/heading";
import { prepareCarried } from "./prepare-carry-human-posture/prepareCarried";
import { prepareGoal } from "./prepare-carry-human-posture/prepareGoal";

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
