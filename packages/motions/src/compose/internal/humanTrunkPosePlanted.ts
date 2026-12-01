import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanLegGoal } from "./AutoMovieMotionHumanLeg";

/*
 * A posture with legs planted on given feet: each named leg a planted goal on
 * its foot's placement, its knee hinted over the foot from the posture's
 * root, so lowering the root bends the knee instead of carrying the foot down
 * with it.
 * Parameter body: The body.
 * Parameter posture: The posture whose root carries the knees' rest places.
 * Parameter feet: Each foot's placement, world frame.
 * Parameter legs: The legs planted.
 * Returns: The posture with those legs' goals.
 */
export function humanTrunkPosePlanted(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >,
  legs: readonly AutoMovieHumanSide[],
): IAutoMovieMotionHumanPosture {
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  for (const side of legs)
    limbs[`${side}Leg`] = humanLegGoal(
      body,
      posture,
      side,
      feet[side],
      true,
    );
  return { ...posture, limbs };
}
