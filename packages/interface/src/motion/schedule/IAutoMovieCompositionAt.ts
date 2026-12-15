import type { IAutoMovieComposition } from "./IAutoMovieComposition";

/** A part aligned to an earlier anchor. */
export interface IAutoMovieCompositionAt
  extends IAutoMovieComposition.IAlignment {
  /** Discriminator. */
  type: "at";

  /**
   * The anchor id of an intent placed earlier in walk order, or the name of a
   * cue track.
   */
  anchor: string;

  /** Seconds after the anchor's instant; may be negative. */
  offset: number;

  /** The aligned part. */
  part: IAutoMovieComposition;
}
