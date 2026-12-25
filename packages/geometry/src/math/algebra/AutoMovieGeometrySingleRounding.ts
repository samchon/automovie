/**
 * How far a place may be off after it went through numbers of single precision.
 *
 * A display holds its vertices and matrices in single precision, so two surfaces that
 * touch by their exact numbers may stand a little apart, or in each other, in the picture.
 * The error grows with the coordinate, so it is a share of it and no fixed length: the same
 * scene at another size is judged alike.
 *
 * @reference Nicholas J. Higham, Accuracy and Stability of Numerical Algorithms, second
 *   edition, chapter 3: a chain of `n` roundings is off by the share `n u / (1 - n u)`.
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
    let farthest: number = 0;
    for (const value of coordinates)
      farthest = Math.max(farthest, Math.abs(value));
    return SHARE * farthest;
  }
}

/**
 * Roundings that a place goes through at most: four for each coordinate of a transform of
 * four rows, for a chain of sixteen transforms. Chosen, not measured.
 */
const ROUNDINGS: number = 64;

/** Share by which one rounding to the nearest number of single precision may be off. */
const ROUNDING: number = 1 / 16_777_216;

/** `ROUNDINGS` roundings one after the other, to first order. */
const SHARE: number = ROUNDINGS * ROUNDING;
