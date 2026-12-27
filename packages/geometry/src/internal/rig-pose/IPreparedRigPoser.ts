import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
} from "@automovie/interface";

import type { IRigPoseInspection } from "./IRigPoseInspection";
import type { IRigPoser } from "./IRigPoser";

/** A poser that shares the numbering and settled values of a checked request. */
export interface IPreparedRigPoser extends IRigPoser {
  /** Coordinate number, or -1 for an unknown or ambiguous name. */
  readonly numberOf: (name: IAutoMovieRigCoordinate) => number;

  /** Report the values that change and defer placement until a consumer needs it. */
  readonly inspect: (pose: IAutoMovieRigPose) => IRigPoseInspection;
}
