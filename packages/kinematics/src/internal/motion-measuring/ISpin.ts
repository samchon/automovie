import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISpinSpread } from "./ISpinSpread";

/** A turn with its first and second rates, in the axes before the turn, radians and seconds. */
export interface ISpin {
  readonly rotation: IAutoMovieQuaternion;
  readonly turning: IAutoMovieVector3;
  readonly turningRate: IAutoMovieVector3;

  /** How far it can be from here over the span of a frame that has a spread. Absent, it stays the same. */
  readonly spread?: ISpinSpread;
}
