import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMovingPlace } from "./IMovingPlace";
import type { IPlaceState } from "./IPlaceState";

/** The axes in which the root of one body is laid: those of its way, or the world without one. */
export interface IRootAxes {
  /** Where the root begins and how it moves there, or why nobody knows. */
  readonly start: IPlaceState | string;

  /**
   * See a frame from these axes: as one place when it stands in them, else as a movement.
   *
   * Two equal frames give one and the same movement. It says why when a frame has no place.
   *
   * @param named The frame, or `null` for the one that counts when a base names none.
   */
  readonly frameOf: (
    named: IAutoMovieResolvedFrame | null,
  ) => IAutoMovieRigidTransform | IMovingPlace | string;
}
