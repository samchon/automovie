import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";

/** Where one coordinate stands while a sound is made. */
export interface IAutoMovieRigSoundValue extends IAutoMovieRigCoordinate {
  /** Its value, in the unit of the coordinate and counted from its rest. */
  readonly value: number;
}
