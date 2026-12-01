import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Another performer's body as an arm goal's obstacles: a law whose hand works
 * on a partner (a hat set on a crown, a jacket held at a collar, a ring slipped
 * on a finger) lays the partner's posed segments on its arm's goal at each
 * second, as `clear` (segments the forearm keeps clear of) and `rests`
 * (segments a palm lies on), so the arm planner keeps the arm out of the
 * partner the way it keeps it out of its own trunk (`HumanArmClearance`).
 */

/*
 * A posture whose limb goal also keeps clear of, or rests on, a partner's
 * segments.
 * Parameter limb: The arm whose goal is extended; a posture without that goal is
 * returned unchanged.
 * Returns: The reader of the posture with the goal's `clear` and `rests`
 * extended, from the law's posture, the segments the forearm keeps clear of and
 * the segments the palm lies on, none when absent.
 */
export function prepareHumanPartnerClearOnto(
  limb: AutoMovieHumanLimb,
): (
  posture: IAutoMovieMotionHumanPosture,
  clear: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  rests?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IAutoMovieMotionHumanPosture {
  const { read, write }: ILimb = limbOf(limb);
  return (
    posture: IAutoMovieMotionHumanPosture,
    clear: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    rests: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
  ): IAutoMovieMotionHumanPosture => {
    const goal: IAutoMovieHumanLimbGoal | undefined = read(posture.limbs);
    if (goal === undefined) return posture;
    return {
      ...posture,
      limbs: write(posture.limbs, {
        ...goal,
        clear: [...(goal.clear ?? []), ...clear],
        ...(rests.length === 0 && goal.rests === undefined
          ? {}
          : { rests: [...(goal.rests ?? []), ...rests] }),
      }),
    };
  };
}

/*
 * A limb's goal in a posture's goals: its reader and the goals with it set.
 */
interface ILimb {
  read: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieHumanLimbGoal | undefined;
  write: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"];
}

/*
 * A limb's place among a posture's goals.
 */
function limbOf(limb: AutoMovieHumanLimb): ILimb {
  switch (limb) {
    case "leftArm":
      return {
        read: ({ leftArm }) => leftArm,
        write: (limbs, leftArm) => ({ ...limbs, leftArm }),
      };
    case "rightArm":
      return {
        read: ({ rightArm }) => rightArm,
        write: (limbs, rightArm) => ({ ...limbs, rightArm }),
      };
    case "leftLeg":
      return {
        read: ({ leftLeg }) => leftLeg,
        write: (limbs, leftLeg) => ({ ...limbs, leftLeg }),
      };
    case "rightLeg":
      return {
        read: ({ rightLeg }) => rightLeg,
        write: (limbs, rightLeg) => ({ ...limbs, rightLeg }),
      };
  }
}
