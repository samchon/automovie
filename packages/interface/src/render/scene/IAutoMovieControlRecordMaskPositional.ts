/**
 * A segmentation mask of a scene without a palette. Each top-level object has a
 * colour that follows from its declared id or its name, so the same object keeps
 * it across versions of a shot. The colours carry no list of what they stand for.
 */
export interface IAutoMovieControlRecordMaskPositional {
  /** The pass. */
  pass: "mask";

  /** Colours by the id or name of the object. */
  kind: "by-name";
}
