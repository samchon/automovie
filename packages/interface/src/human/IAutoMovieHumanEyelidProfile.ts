/**
 * Skin depth and outward slope at the outer edge of a generated lid band.
 *
 * The interface package owns these declarations; AutoMovieHumanEyelidProfile in
 * Human supplies their runtime values.
 */
export namespace IAutoMovieHumanEyelidProfile {
  /** Boundary measurements supplied to the prepared lid profile reader. */
  export interface IGenerateSkin {
    /**
     * Skin depth from the globe centre at the lid band's outer edge,
     * millimetres.
     */
    x: number;
    /** Derivative of skin depth per millimetre outward at that band edge. */
    k: number;
  }
}
