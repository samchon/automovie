import type { IAutoMovieVector3 } from "@automovie/interface";

/** One connected line where a plane cuts the skin, in the skin's frame and metres. */
export interface IHumanSkinContour {
  /** Every point where the plane crosses a skin edge, once, unordered. */
  readonly points: readonly IAutoMovieVector3[];

  /** The chords across the cut triangles, as pairs of `points`. */
  readonly chords: readonly (readonly [number, number])[];

  /** Original triangle index of each chord, before component separation. */
  readonly faces: readonly number[];
}
