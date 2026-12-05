import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanLimbFitFrame,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The frame a fit of a pose and a goal is solved in, or null when it stays in
 * the world.
 * Parameter pose: The pose before the fit.
 * Parameter goal: The limb's goal.
 * Returns: The frame, or null.
 */
export function HumanLimbFitFrame(
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieMotionHumanLimbFitFrame.IFrame | null {
  if (
    pose.root === null ||
    goal.on !== undefined ||
    goal.clear !== undefined ||
    goal.clearExternal !== undefined ||
    goal.rests !== undefined
  )
    return null;
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    pose.root.rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const heading: number = (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;
  return {
    x: pose.root.translation.x,
    y: pose.root.translation.y,
    z: pose.root.translation.z,
    into: about(-heading),
  };
}

/**
 * The turn about the world's up.
 */
const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
