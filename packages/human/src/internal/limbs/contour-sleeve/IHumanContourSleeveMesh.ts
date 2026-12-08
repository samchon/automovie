/**
 * Indexed triangle mesh returned by closed contour-strip sleeve tessellation.
 */
export interface IHumanContourSleeveMesh {
  /** Flat interleaved `[x, y, z, ...]` vertex coordinates preserved verbatim, mm. */
  readonly positions: number[];
  /** Flat triangle vertex indices referencing `positions`. */
  readonly indices: number[];
}
