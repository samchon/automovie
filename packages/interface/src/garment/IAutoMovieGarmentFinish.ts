/**
 * How the free edge of an opening is finished. A hem turned twice has three plies, an edge
 * turned once or folded over its own cloth has two, and a cut edge such as leather has one.
 *
 * The cloth that is turned in is the allowance of the edge's runs, so an allowance of 20 mm
 * makes a hem of 20 mm turned once, or of 10 mm turned twice. As far as it reaches, the
 * cloth is heavier and stiffer.
 */
export interface IAutoMovieGarmentFinish {
  /** The opening, or the overlay whose edge is sewn onto the face of another piece. */
  readonly opening: string;

  /**
   * Cloths that lie on each other at the edge, on the inner side of the garment.
   *
   * @type uint32
   * @minimum 1
   */
  readonly plies: number;
}
