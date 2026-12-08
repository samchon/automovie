import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * A goal that rides no bone, for a reading that has none: only its absent
 * attachment is read.
 */
export const NOWHERE: IAutoMovieHumanLimbGoal = {
  point: { x: 0, y: 0, z: 0 },
  bend: { x: 0, y: 0, z: 0 },
};
