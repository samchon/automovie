import type {
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { prepareToClinicalAngle } from "../../joint-rom/prepareToClinicalAngle";

/** Prepare the lift of three numeric rig angles through the clinical frame. */
export function prepareClinicalJointAngles(
  frame: IAutoMovieRestFrame | undefined,
): (rig: IAutoMovieResolvedJointAngles) => IAutoMovieResolvedJointAngles {
  const flexion: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame?.flexion);
  const abduction: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame?.abduction);
  const twist: (rig: number | null) => number | null = prepareToClinicalAngle(
    frame?.twist,
  );
  // A clinical reader only returns null for a null input; these are numbers.
  return (rig: IAutoMovieResolvedJointAngles): IAutoMovieResolvedJointAngles => ({
    flexion: flexion(rig.flexion)!,
    abduction: abduction(rig.abduction)!,
    twist: twist(rig.twist)!,
  });
}
