import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The orientation a turning flight hands to playback at any action second. */
export interface IFlightTurn {
  /** The root's world orientation at an action second. */
  readonly orientation: (time: number) => IAutoMovieQuaternion;
}
