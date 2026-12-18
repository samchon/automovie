import type { IAutoMovieEntity } from "../../../entity/IAutoMovieEntity";
import type { IAutoMovieVehicle } from "../../../entity/IAutoMovieVehicle";
import type { IAutoMovieMotionGuide } from "./IAutoMovieMotionGuide";

/** A vehicle whose wheels, tracks, forks or hull answer to the way it goes. */
export interface IAutoMovieMotionMovementVehicle {
  /** The vehicle. */
  readonly type: "vehicle";

  /** The rig that names every link of the sheet. */
  readonly entity: IAutoMovieEntity<string>;

  /** Its kinematic sheet. */
  readonly vehicle: IAutoMovieVehicle<string> | IAutoMovieVehicle.ITowed<string>;

  /** What it follows: an authored trajectory or the entity that draws it. */
  readonly guide: IAutoMovieMotionGuide;
}
