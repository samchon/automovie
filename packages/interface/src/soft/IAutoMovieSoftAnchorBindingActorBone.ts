import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * The `kind: "actor-bone"` variant of `IAutoMovieSoftAnchorBinding`.
 *
 * @todo Waits for the engine to give the frame of any joint to a soft body.
 *   Then that frame replaces the bone here.
 */
export interface IAutoMovieSoftAnchorBindingActorBone {
  /** Bind to a humanoid bone on an actor. */
  kind: "actor-bone";

  /** Stable actor participant identity. */
  actor: string;

  /** Humanoid bone that owns the local point. */
  bone: string;

  /** Bone-local anchor offset in meters. */
  offset: IAutoMovieVector3;
}
