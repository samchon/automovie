/**
 * Dimensionless trunk section proportions and the shoulder's places.
 * Runtime construction and admission remain with
 * AutoMovieHumanTrunkShapes in Human.
 */
export namespace IAutoMovieHumanTrunkShapes {
  /** The shape at one station. */
  export interface IShape {
    /** Depth over breadth: front plus back depth over twice the half width. */
    depthRatio: number;

    /** The front depth's share of the whole depth. */
    frontShare: number;

    /** Forward place of the widest point, a share of stature. */
    middle: number;

    /** Squareness of the front quadrant. */
    squareFront: number;

    /** Squareness of the back quadrant. */
    squareBack: number;
  }

  /**
   * At the shoulder point, with the arms: the front, the back and the widest
   * point's places as shares of stature, and the squareness.
   */
  export interface IShoulder {
    /** The foremost skin's place as a fraction of stature. */
    front: number;
    /**
     * The rearmost skin's place as a fraction of stature; posterior coordinates
     * are negative.
     */
    back: number;
    /** Forward place of maximum breadth as a fraction of stature. */
    middle: number;
    /** Dimensionless front-quadrant superellipse exponent. */
    squareFront: number;
    /** Dimensionless posterior-quadrant superellipse exponent. */
    squareBack: number;
  }
}
