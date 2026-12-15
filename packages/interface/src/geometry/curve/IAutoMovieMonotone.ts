/** Writable first-derivative storage for the monotone cubic kernel. */
export namespace IAutoMovieMonotone {
  /** Writable derivative destination with one scalar for each admitted knot. */
  export interface ISlopeSlopes {
    /** First derivative at the knot of this index. */
    [index: number]: number;
  }
}
