import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Single-axis kinematic joint between two ports.
 *
 * `"hinge"` rotates about port `+Y` in degrees and `"slide"` translates along port `+Y`
 * in metres. The two ports meet at {@link home}, where their `+X` coincide. A coordinate
 * `q` turns or slides the target by `q - home` from there.
 */
export interface IAutoMoviePartAxis {
  readonly type: "hinge" | "slide";

  /** Supporting port reference on the source occurrence. */
  readonly from: IAutoMoviePartRef;

  /** Base port reference on the target occurrence. */
  readonly to: IAutoMoviePartRef;

  /**
   * Closed `[minimum, maximum]` travel limits (degrees for `"hinge"`, metres for `"slide"`),
   * or `"endless"` for an unbounded hinge.
   */
  readonly range:
    | readonly [
        IAutoMovieModelDeclaration.IExpression<string>,
        IAutoMovieModelDeclaration.IExpression<string>,
      ]
    | "endless";

  /**
   * Limit a bounded range to the first contact in each direction from
   * `home`, with the other joints at rest unless the stop specifies
   * `coupled`. A direction with no contact
   * keeps its stated limit. Absent or empty, use the whole range.
   */
  readonly stops?: readonly IAutoMoviePartAxis.IStop[];

  /**
   * Coordinate within `range` at which the ports meet and the model rests (degrees for
   * `"hinge"`, metres for `"slide"`). Defaults to 0 when absent.
   */
  readonly home?: IAutoMovieModelDeclaration.IExpression<string>;

  /** Drive ownership mode for this axis; defaults to `"independent"` when absent. */
  readonly drive?: "independent" | "follower" | "passive";

  /** Draw choice conditions gating whether this join applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}

export namespace IAutoMoviePartAxis {
  /** Contact between a moving point and a fixed plane in the enclosing assembly. */
  export interface IStop {
    /** Port whose origin moves with the target of this joint. */
    readonly point: IAutoMoviePartRef;

    /** Port outside the moving subtree. Its origin and `+Y` give the plane and its normal. */
    readonly plane: IAutoMoviePartRef;

    /**
     * Move the point through the intervening joints that follow this axis by
     * fixed ratios or nonrepeating tables in the assembly. The plane stays at
     * home. Absent, only this axis moves.
     */
    readonly coupled?: true;
  }
}
