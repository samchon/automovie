import { singleRoundingReach } from "../../internal/single-rounding/singleRoundingReach";

/**
 * How far a place may be off after it went through numbers of single precision.
 *
 * A display holds its vertices and matrices in single precision, so two surfaces that
 * touch by their exact numbers may stand a little apart, or in each other, in the picture.
 * The error grows with the coordinate, so it is a share of it and no fixed length: the same
 * scene at another size is judged alike.
 */
export namespace AutoMovieGeometrySingleRounding {
  /**
   * Measure how far a place with these coordinates may be off.
   *
   * Two places that are each off by this much lie apart by the sum of both at most.
   *
   * @param coordinates The coordinates of the place, or of both corners of a box, in any unit.
   * @returns The distance in the same unit, 0 at the origin.
   */
  export function reach(...coordinates: readonly number[]): number {
    return singleRoundingReach(...coordinates);
  }
}
