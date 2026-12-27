import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Single-axis kinematic joint between two ports.
 *
 * `"hinge"` rotates about port `+Y` in degrees and `"slide"` translates along port `+Y`
 * in metres, with `+X` defining zero angle.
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
   * Authored rest coordinate within `range` (degrees for `"hinge"`, metres for `"slide"`).
   * Defaults to 0 when absent.
   */
  readonly home?: IAutoMovieModelDeclaration.IExpression<string>;

  /** Drive ownership mode for this axis; defaults to `"independent"` when absent. */
  readonly drive?: "independent" | "follower" | "passive";
}
