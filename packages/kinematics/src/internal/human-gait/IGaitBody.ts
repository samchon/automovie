import type { IAutoMovieVector3 } from "@automovie/interface";

/** The measurements of a standing body that the laws read, in metres. */
export interface IGaitBody {
  /** The hip joint's height, the leg length of the speed laws. */
  hipHeight: number;

  /** The centre of mass's height. */
  centreHeight: number;

  /** The sole's length. */
  soleLength: number;

  /** The sole's breadth. */
  soleBreadth: number;

  /** The distance between the middles of both soles. */
  spacing: number;

  /** How far each resting sole turns out from the heading, degrees. */
  toeOut: number;

  /** The root from the middle between both soles, +Z along the heading. */
  root: IAutoMovieVector3;
}
