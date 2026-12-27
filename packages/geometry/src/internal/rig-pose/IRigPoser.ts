import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { INumberedRig } from "./INumberedRig";
import type { IPosedRig } from "./IPosedRig";
import type { IRigValueReader } from "./IRigValueReader";

/** The rig of a drawn model, ready to take poses. */
export interface IRigPoser {
  /** The rig in numbers. */
  readonly rig: INumberedRig;

  /** The rig while nothing is asked of it. */
  readonly rest: IPosedRig;

  /**
   * Give all coordinates their values and all links their places.
   *
   * @param held Places in the frame of the model of the links that another rig of the same body
   *   has moved already, by id. The values that move them still lead what follows them.
   */
  readonly pose: (
    pose: IAutoMovieRigPose,
    held?: ReadonlyMap<string, IAutoMovieRigidTransform>,
  ) => IPosedRig;

  /**
   * Prepare the reader of one named value: a coordinate, a channel or an axis of a reading. It is
   * `null` when the rig has none of that name.
   */
  readonly valueOf: (
    coordinate: IAutoMovieRigCoordinate,
  ) => IRigValueReader | null;
}
