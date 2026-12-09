import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

/** Transverse muzzle line and orthonormal oral frame anchored at the anterior incisors behind stomion. */
export interface IHumanFaceMuzzle {
  readonly frame: IAutoMovieHumanSegmentFrame;
  readonly half: number;
}
