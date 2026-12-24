import type { IAutoMovieVector3 } from "@automovie/interface";

/** The directions that a limb may take, inside a border that was measured about its rest. */
export interface ILimbReach {
  /** Direction of its twist axis at rest, a unit vector. */
  readonly along: IAutoMovieVector3;

  /** Direction from which the azimuth counts, square to `along`. */
  readonly from: IAutoMovieVector3;

  /** Direction of an azimuth of 90 degrees. */
  readonly across: IAutoMovieVector3;

  /** The greatest angle from rest at an azimuth, both in degrees. */
  readonly most: (azimuth: number) => number;

  /** Degrees by which a direction of the twist axis lies beyond the border. Inside it is below zero. */
  readonly past: (direction: IAutoMovieVector3) => number;
}
