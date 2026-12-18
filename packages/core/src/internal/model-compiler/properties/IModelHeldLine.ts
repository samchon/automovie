import type { IAutoMovieVector3 } from "@automovie/interface";

/** A taut line as a holding site meets it. */
export interface IModelHeldLine {
  /** Unit direction of the line, either way. */
  readonly along: IAutoMovieVector3;

  /** Its whole length, metres. */
  readonly length: number;

  /** Metres it runs on beyond the site. */
  readonly overhang: number;
}
