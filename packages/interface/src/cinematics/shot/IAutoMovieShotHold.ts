import type { IAutoMovieCompilerLocation } from "../../compiler";

/** Freeze the desired pose once. Push and joint focus still follow playback. */
export interface IAutoMovieShotHold {
  readonly type: "hold";
  readonly location?: IAutoMovieCompilerLocation;
  /** Film second within the shot's source range. */
  readonly seconds: number;
}
