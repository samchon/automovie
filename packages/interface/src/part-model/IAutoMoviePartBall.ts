import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieRigFreedom } from "../rig/IAutoMovieRigFreedom";
import type { IAutoMovieRigJointBall } from "../rig/IAutoMovieRigJointBall";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Three-freedom swing-and-twist ball joint between two part ports, matching
 * {@link IAutoMovieRigJointBall} with its axis and side expressed in the
 * supporting port's frame.
 *
 * Publishes its three coordinates (`x`, `y`, `twist`, all in degrees) as
 * controls and preserves names, ranges and mirrored senses through nested uses.
 */
export interface IAutoMoviePartBall {
  readonly type: "ball";

  /** Supporting port reference on the source occurrence. */
  readonly from: IAutoMoviePartRef;

  /** Base port reference on the target occurrence. */
  readonly to: IAutoMoviePartRef;

  /** Unit twist axis in the supporting port's frame. */
  readonly axis: IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

  /** Unit direction square to {@link axis} in the supporting port's frame. */
  readonly side: IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

  /** Swing freedom about {@link side}, degrees. */
  readonly x: IAutoMovieModelDeclaration.IBind<IAutoMovieRigFreedom, string>;

  /** Swing freedom about {@link axis} cross {@link side}, degrees. */
  readonly y: IAutoMovieModelDeclaration.IBind<IAutoMovieRigFreedom, string>;

  /** Twist freedom about the child's own {@link axis}, degrees. */
  readonly twist: IAutoMovieModelDeclaration.IBind<IAutoMovieRigFreedom, string>;

  /** Optional measured swing border replacing the default quarter ellipses. */
  readonly border?: IAutoMovieModelDeclaration.IBind<IAutoMovieRigJointBall.IBorder, string>;

  /** Optional swing-dependent twist bounds. */
  readonly twistBySwing?: readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieRigJointBall.ITwist,
    string
  >[];

  /** Drive ownership mode for this joint; defaults to `"independent"` when absent. */
  readonly drive?: "independent" | "follower" | "passive";

  /** Draw choice conditions gating whether this join applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}
