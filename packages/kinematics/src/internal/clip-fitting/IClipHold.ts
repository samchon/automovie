import type { IAutoMovieVector3 } from "@automovie/interface";

/** The one place of a touch for a whole span. */
export interface IClipHold {
  /** The place seen from the support, metres. */
  readonly place: IAutoMovieVector3;

  /** The rotation vector seen from the support, degrees. */
  readonly turn: IAutoMovieVector3;

  /** Greatest distance along the support of a sample from that place, metres. */
  readonly slide: number;

  /** Greatest distance of a sample from the support, metres. */
  readonly lift: number;

  /** Greatest distance of the sites that touch together from their common plane, metres. */
  readonly bent: number;
}
