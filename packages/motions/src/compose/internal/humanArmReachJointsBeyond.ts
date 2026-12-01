import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IHumanArmReachJointsDisplaced } from "./IHumanArmReachJointsDisplaced";
import type { IHumanArmReachJointsPast } from "./IHumanArmReachJointsPast";

/*
 * The joint axis farthest past the rig's range, named on the arm's own side
 * (a left arm is solved as its mirror image's right); null when every one is
 * within the range tolerance (`AutoMovieEngineRomTolerance`).
 * Parameter side: The arm.
 * Parameter displacements: The joints' displacements by their clamps.
 * Returns: The farthest, or null.
 */
export function humanArmReachJointsBeyond(
  side: AutoMovieHumanSide,
  displacements: readonly IHumanArmReachJointsDisplaced[],
): IHumanArmReachJointsPast | null {
  let worst: IHumanArmReachJointsPast | null = null;
  for (const d of displacements)
    if (
      d.degrees > AutoMovieEngineRomTolerance &&
      (worst === null || d.degrees > worst.degrees)
    )
      worst = {
        bone: `${side}${d.part}`,
        axis: d.axis,
        degrees: d.degrees,
      };
  return worst;
}
