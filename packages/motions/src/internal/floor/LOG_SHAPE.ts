import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

/**
 * The straight body of a log roll, the arms overhead along it. The angles are
 * provisional, missing: the joint angles of a log roll's straight body.
 */
export const LOG_SHAPE: IAutoMovieMotionHumanExerciseKey.IShape = {
  both: {
    hip: 0,
    spread: 3,
    knee: 3,
    ankle: -20,
    shoulder: 160,
    raise: 5,
    elbow: 10,
  },
};
