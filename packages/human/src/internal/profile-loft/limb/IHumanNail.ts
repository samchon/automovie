import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Nail of a digit, laid on the digit's skin. */
export interface IHumanNail {
  /** Half the breadth of the plate, in millimetres. */
  readonly wide: number;
  /** Half the angle that the plate spans round the digit, in degrees. */
  readonly span: number;
  /** Place on the digit at a share of the plate's length. */
  placeAt(share: number): number;

  /** Distance from the middle of the plate at a share of its length: 1 at the root and at the free edge. */
  far(share: number): number;
  /** The same across the plate too: 1 on its outline, more outside. `x` counts halves of its breadth. */
  distance(share: number, x: number): number;
  /** How far the plate has left the skin beside it at a share of its length: nothing at the root, wholly at the free edge. */
  free(share: number): number;
  /** Way out of the digit's skin. */
  readonly out: {
    (place: number, direction: number): AutoMovieVector3Tuple;
    /** Sample the same normal stencil one section at a time. */
    row?(place: number, turns: readonly number[]): AutoMovieVector3Tuple[];
  };
}
