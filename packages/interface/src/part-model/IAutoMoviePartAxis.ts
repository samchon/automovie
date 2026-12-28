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
   * Coordinate within `range` at which the ports meet and the model rests (degrees for
   * `"hinge"`, metres for `"slide"`). Defaults to 0 when absent.
   */
  readonly home?: IAutoMovieModelDeclaration.IExpression<string>;

  /** Drive ownership mode for this axis; defaults to `"independent"` when absent. */
  readonly drive?: "independent" | "follower" | "passive";

  /** Draw choice conditions gating whether this join applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}
