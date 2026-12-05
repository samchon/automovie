import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A centre line: the natural C2 cubic through landmarks by chord length, each coordinate its own spline of the cumulative chord.
 */
export interface IHumanFeatureTemplateLine {
  /** The landmarks' parameters, their cumulative chord, mm. */
  knots: number[];

  /** The parameter's end, the landmarks' total chord, mm. */
  end: number;

  /** The line's arc length, mm. */
  length: number;

  point(u: number): AutoMovieVector3Tuple;

  tangent(u: number): AutoMovieVector3Tuple;

  /** The arc length from the start to `u`. */
  arc(u: number): number;

  /** The parameter at arc length `s`. */
  at(s: number): number;

  /** The parameter of the line's point nearest `p`. */
  nearest(p: AutoMovieVector3Tuple): number;
}
