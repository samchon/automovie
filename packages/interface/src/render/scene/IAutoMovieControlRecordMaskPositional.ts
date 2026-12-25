import type { IAutoMovieMaskColor } from "./IAutoMovieMaskColor";

/**
 * A segmentation mask of a scene without a palette. Each top-level object has a
 * colour that follows from its declared id or its name, so the same object keeps
 * it across versions of a shot.
 */
export interface IAutoMovieControlRecordMaskPositional {
  /** The pass. */
  pass: "mask";

  /** Colours by the id or name of the object. */
  kind: "by-name";

  /**
   * The objects that the frames were drawn from, in the order of their addresses, each with its
   * colour; black is the background. An object stands twice where another shot gave it another
   * colour, to tell it from an object of that shot.
   */
  colors: readonly IAutoMovieMaskColor[];
}
