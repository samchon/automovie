import type {
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmPlayedWritten } from "./AutoMovieMotionHumanArmPlayed";
import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import type { TrajectoryHumanElbowPathLimb } from "./TrajectoryHumanElbowPathLimb";
import { trajectoryHumanElbowPathSide } from "./trajectoryHumanElbowPathSide";

/*
 * The swivel and branch of the planned arm at a second, read in closed form
 * from the plan's posture with the arm written as the plan plays it
 * (`readHumanLimbSeed`).
 * Parameter body: The body.
 * Parameter posture: The plan's posture at the second.
 * Parameter limb: The arm.
 * Parameter arm: The planned arm at the second.
 * Returns: Its seed; none where the arm shows none.
 */
export function trajectoryHumanElbowPathSeed(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  limb: TrajectoryHumanElbowPathLimb,
  arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
): IAutoMovieSwivelSeed | null {
  return readHumanLimbSeed(
    body,
    resolveHumanPosture(
      body,
      humanArmPlayedWritten(
        posture,
        trajectoryHumanElbowPathSide(limb),
        arm,
        arm.digits,
      ),
    ).pose,
    limb,
  );
}
