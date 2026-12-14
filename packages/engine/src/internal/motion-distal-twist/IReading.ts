import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IMiss } from "./IMiss";

/**
 * A distance from the start toward the chosen twist, degrees, with the mid
 * articulation clamped there and its effector miss.
 */
export interface IReading {
  distance: number;
  joint: IAutoMovieJointPose;
  read: IMiss;
  low: IAutoMovieQuaternion | undefined;
}
