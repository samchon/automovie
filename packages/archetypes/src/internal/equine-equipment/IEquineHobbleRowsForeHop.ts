import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One hobbled hop of the fores together.
 */
export interface IEquineHobbleRowsForeHop {
  /** The pitch's pivot between the hind hooves, in the world. */
  pivot: IAutoMovieVector3;

  /** The fores' distance ahead of the pivot, metres. */
  reach: number;

  /** The left fore hoof's path over the hop's share. */
  left: (share: number) => IAutoMovieVector3;

  /** The right fore hoof's path over the hop's share. */
  right: (share: number) => IAutoMovieVector3;
}
