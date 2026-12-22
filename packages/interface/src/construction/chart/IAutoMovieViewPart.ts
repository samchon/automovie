import type { IAutoMovieConstructionOutlineJet } from "../assembly/IAutoMovieConstructionOutlineJet";
import type { IAutoMovieConstructionOutlineParameter } from "../assembly/IAutoMovieConstructionOutlineParameter";
import type { IAutoMovieConstructionOutlineRange } from "../assembly/IAutoMovieConstructionOutlineRange";

/** Named scalar outlines along a station axis. */
export namespace IAutoMovieViewPart {
  /**
   * One named scalar measurement at a physical station in millimetres. An
   * optional jet supplies its first and second derivatives in the whole
   * outline's normalized parameter.
   */
  export interface IKnot {
    /**
     * Measurement site label carried into outline diagnostics and source
     * inspection.
     */
    site: string;

    /** Physical station of this source knot in millimetres. */
    station: number;

    /**
     * Scalar value at the site in the outline's units, such as chart
     * millimetres, length in millimetres or a dimensionless share.
     */
    value: number;

    /**
     * Optional derivatives of the value with respect to the whole source span's
     * normalized parameter. The derivative values use the scalar's units.
     */
    jet?: IAutoMovieConstructionOutlineJet;
  }

  /**
   * Scalar outline through at least two named knots with increasing stations.
   * The default is a natural cubic in its interpolation coordinate. Authored
   * jets or a range request quintic interpolation. Outside the knot span,
   * permitted queries use the endpoint tangent. A pole parameter changes the
   * derivative coordinate.
   */
  export interface IOutline {
    /**
     * At least two named scalar knots by increasing physical station.
     *
     * @minItems 2
     */
    knots: IAutoMovieViewPart.IKnot[];

    /**
     * Optional interpolation map with endpoint lengths in kernel millimetres.
     * Nonclosing outlines may use a nonzero value at a parameter endpoint.
     */
    parameter?: IAutoMovieConstructionOutlineParameter;

    /**
     * Optional scalar range in the outline's own units. The quintic preparation
     * checks a sufficient control hull on the closed knot span.
     */
    range?: IAutoMovieConstructionOutlineRange;
  }
}
