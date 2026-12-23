/** The depth a draw page measured for an `IAutoMovieDrawDepthCall`. */
export interface IAutoMovieDrawDepthResult {
  /**
   * The shot the picture shows, equal for two seconds of one placed shot and
   * null for a subject without a sequence.
   */
  shot: string | null;

  /**
   * The least and the greatest camera-space distance in metres over the pixels
   * a surface covers, or null when none is covered.
   */
  extent: IAutoMovieDrawDepthResult.IExtent | null;
}
export namespace IAutoMovieDrawDepthResult {
  /** Two camera-space distances in metres. */
  export interface IExtent {
    /** The nearest covered distance. */
    near: number;

    /** The farthest covered distance. */
    far: number;
  }
}
