import { AutoMovieCoreRomTolerance } from "@automovie/core";
import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanArmReachJointsDisplaced } from "./IHumanArmReachJointsDisplaced";
import type { IHumanArmReachJointsPast } from "./IHumanArmReachJointsPast";

/**
 * The joint axis farthest past the rig's range, named on the arm's own side
 * (a left arm is solved as its mirror image's right); null when every one is
 * within the range tolerance (`AutoMovieCoreRomTolerance`).
 * Parameter side: The arm.
 * Returns: The reader of the farthest, or null, at the joints' displacements by
 * their clamps.
 */
export function prepareHumanArmReachJointsBeyond(
  side: AutoMovieHumanSide,
): (
  displacements: readonly IHumanArmReachJointsDisplaced[],
) => IHumanArmReachJointsPast | null {
  return (
    displacements: readonly IHumanArmReachJointsDisplaced[],
  ): IHumanArmReachJointsPast | null => {
    let worst: IHumanArmReachJointsDisplaced | null = null;
    for (const d of displacements)
      if (
        d.degrees > AutoMovieCoreRomTolerance &&
        (worst === null || d.degrees > worst.degrees)
      )
        worst = d;
    return worst === null
      ? null
      : {
          bone: `${side}${worst.part}`,
          axis: worst.axis,
          degrees: worst.degrees,
        };
  };
}
