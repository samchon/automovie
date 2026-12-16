import type { AutoMovieHumanSide } from "@automovie/interface";

/** Coordinates of a physical point in the pelvis and leg sections. */
export interface ITrouserStation {
  readonly side: AutoMovieHumanSide;
  readonly seatX: number;
  readonly seatZ: number;
  readonly legX: number;
  readonly legZ: number;
  readonly height: number;
  readonly blend: number;
}
