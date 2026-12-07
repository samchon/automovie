import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { DEG2RAD as DEGREE } from "../../rotation/quaternion/DEG2RAD";
import type { IMotionTrajectoryPathPose } from "../geometry/IMotionTrajectoryPathPose";
import type { IMotionTrajectoryPathRow } from "../geometry/IMotionTrajectoryPathRow";
import type { IMotionTrajectoryJerkState } from "./IMotionTrajectoryJerkState";

/**
 * A reader of the state on one row by the profile's state there.
 */
export function prepareMotionTrajectoryRowState(
  row: IMotionTrajectoryPathRow,
): (
  sample: IMotionTrajectoryJerkState,
) => IAutoMovieMotionTrajectory.IState {
  // Nose up by the grade's angle in the direction of travel: a turn about the entity's own `+X` by the negative angle, since a positive one tips `+Z` down.
  const climb: number =
    row.rise === 0
      ? 0
      : (Math.atan(row.rise / row.run) / DEGREE) * (row.reverse ? -1 : 1);
  const tipped: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-climb);
  const direction: number = row.reverse ? -1 : 1;
  const grade: number = row.rise === 0 ? 0 : row.rise / row.run;
  const squared: number = row.span * row.span;
  const yawed: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const rotation: (heading: number) => IAutoMovieQuaternion = (
    heading: number,
  ): IAutoMovieQuaternion => {
    const yaw: IAutoMovieQuaternion = yawed(heading);
    return climb === 0
      ? yaw
      : AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(yaw, tipped),
        );
  };
  return ({
    distance,
    speed,
    acceleration,
    jerk,
  }: IMotionTrajectoryJerkState): IAutoMovieMotionTrajectory.IState => {
    const along: number = Math.min(row.span, distance - row.from);
    const pose: IMotionTrajectoryPathPose = row.advance(along);
    return {
      distance,
      speed,
      acceleration,
      jerk,
      progress: row.progress + direction * along,
      grade,
      curvature: pose.curvature,
      curvatureRate: (pose.rate * row.run) / row.span,
      curvatureSecond: (pose.second * row.run * row.run) / squared,
      reverse: row.reverse,
      placement: {
        translation: { x: pose.x, y: pose.y, z: pose.z },
        rotation: rotation(pose.heading),
        scale: { x: 1, y: 1, z: 1 },
      },
    };
  };
}
