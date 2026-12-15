import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";

/** Position and analytic partials of a rational Hermite-Gregory chart. */
export namespace IAutoMovieEvaluateHermiteGregory64 {
  /**
   * One boundary's position and first derivatives at one edge parameter, all in
   * the common frame and length unit.
   */
  export interface IBoundaryJet {
    /** Position on the edge. */
    point: AutoMovieVector3Tuple;

    /** Derivative of the position along the edge, per unit edge parameter. */
    tangent: AutoMovieVector3Tuple;

    /**
     * Derivative across the edge, along increasing chart v for the bottom and
     * top edges and increasing chart u for the right and left edges.
     */
    cross: AutoMovieVector3Tuple;

    /** Derivative of `cross` along the edge, per unit edge parameter. */
    crossTangent: AutoMovieVector3Tuple;
  }

  /**
   * One edge of the unit-square chart as a jet field.
   *
   * The parameter `t` in `[0, 1]` is chart u on the bottom and top edges and
   * chart v on the right and left edges, increasing with that coordinate
   * whatever the boundary walk.
   */
  export type Boundary = (t: number) => IBoundaryJet;

  /**
   * Newly allocated position and analytic first partials at one unit-square
   * query. Four boundary functions carry position, along-edge tangent, cross
   * derivative and its along-edge derivative, in bottom/right/top/left order.
   * Cross derivatives always follow increasing chart u or v, independently of
   * boundary walk. Corner positions and first derivatives must be compatible;
   * mixed derivatives may differ. Distance-weighted Gregory twists reconcile
   * those mixed corner values. The result is rational, with removable corner
   * limits, and is not a bicubic. The evaluator checks four edges and u,v in
   * [0,1]. Boundary-jet compatibility and finite output arithmetic remain
   * caller premises; callback exceptions propagate and callbacks are not
   * retained after the query.
   */
  export interface IResult {
    /**
     * Evaluated Cartesian position in the common boundary-jet frame and length
     * unit.
     */
    point: AutoMovieVector3Tuple;

    /**
     * Analytic dP/du for increasing normalized u; length per unit u, not a unit
     * tangent.
     */
    du: AutoMovieVector3Tuple;

    /**
     * Analytic dP/dv for increasing normalized v; length per unit v, not a unit
     * tangent.
     */
    dv: AutoMovieVector3Tuple;
  }
}
