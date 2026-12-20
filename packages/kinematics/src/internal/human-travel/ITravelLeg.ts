import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ITravelLeg {
  readonly ankle: IAutoMovieVector3;
  readonly pole: IAutoMovieVector3;
  readonly vertical: number;
  readonly minimum: number;
  readonly fore: number;
  readonly dropLimit: number;
  readonly slopeLimit: number;
  depth(fore: number): number;
  /** Toe-down angle needed to keep an unloaded ankle inside its range. */
  pitch(fore: number, vertical: number): number;
}
