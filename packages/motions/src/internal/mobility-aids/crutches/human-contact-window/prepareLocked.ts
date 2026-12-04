import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IContacts as IHumanContactWindowContacts } from "./IContacts";
import type { LockedGoal as HumanContactWindowLockedGoal } from "./LockedGoal";
import { prepareLockedGoal } from "./prepareLockedGoal";

/**
 * A plan's posture with each foot's lock laid on its leg goal: the goal's
 * point and bend moved by the lock's offset from the animated toe at the
 * second (`fromPath`), as the source's controller moves the heel's IK target
 * by the locked contact's offset (`controller.cpp`). A leg with no world goal
 * is left as it is.
 * Parameter path: The plan's contacts, timed and locked.
 * Parameter end: The plan's end, seconds.
 * Returns: The reader of the posture with its feet locked, at the plan's
 * posture at an action second and that second.
 */
export function prepareLocked(
  path: IHumanContactWindowContacts,
  end: number,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const left: HumanContactWindowLockedGoal = prepareLockedGoal(path.offsets.leftFoot, end);
  const right: HumanContactWindowLockedGoal = prepareLockedGoal(path.offsets.rightFoot, end);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const { leftLeg, rightLeg }: IAutoMovieMotionHumanPosture["limbs"] =
      posture.limbs;
    return {
      ...posture,
      limbs: {
        ...posture.limbs,
        ...(leftLeg === undefined || leftLeg.on !== undefined
          ? {}
          : { leftLeg: left(leftLeg, t) }),
        ...(rightLeg === undefined || rightLeg.on !== undefined
          ? {}
          : { rightLeg: right(rightLeg, t) }),
      },
    };
  };
}
