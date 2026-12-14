import type { IAutoMovieVector3 } from "@automovie/interface";

/** A plane with a unit normal and half of gravity's share along it. */
export interface IUnitPlane {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  fall: number;
  restitution: number;
  friction: number;
}
