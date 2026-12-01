import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanLegGoal } from "./humanLegGoal";

/*
 * A posture with legs planted on given feet: each named leg a planted goal on
 * its foot's placement, its knee hinted over the foot from the posture's
 * root, so lowering the root bends the knee instead of carrying the foot down
 * with it.
 * Parameter body: The body.
 * Parameter feet: Each foot's placement, world frame.
 * Parameter legs: The legs planted.
 * Returns: The reader of a posture, whose root carries the knees' rest places,
 * with those legs' goals.
 */
export function prepareHumanTrunkPosePlanted(
  body: IAutoMovieMotionHumanBody,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >,
  legs: readonly AutoMovieHumanSide[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const plants: readonly ((
    posture: IAutoMovieMotionHumanPosture,
  ) => Pick<IAutoMovieMotionHumanPosture["limbs"], "leftLeg" | "rightLeg">)[] =
    legs.map((side: AutoMovieHumanSide) => {
      const goal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
        body,
        side,
      );
      const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
      return side === "left"
        ? (posture: IAutoMovieMotionHumanPosture) => ({
            leftLeg: goal(posture, foot, true),
          })
        : (posture: IAutoMovieMotionHumanPosture) => ({
            rightLeg: goal(posture, foot, true),
          });
    });
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    limbs: plants.reduce(
      (
        limbs: IAutoMovieMotionHumanPosture["limbs"],
        plant,
      ): IAutoMovieMotionHumanPosture["limbs"] => ({
        ...limbs,
        ...plant(posture),
      }),
      posture.limbs,
    ),
  });
}
