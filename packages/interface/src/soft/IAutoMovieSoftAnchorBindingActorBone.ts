import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/** The `kind: "actor-bone"` variant of `IAutoMovieSoftAnchorBinding`. */
export interface IAutoMovieSoftAnchorBindingActorBone {
  /** Bind to a humanoid bone on an actor. */
  kind: "actor-bone";

  /** Stable actor participant identity. */
  actor: string;

  /** Humanoid bone that owns the local point. */
  bone: AutoMovieHumanoidBone;

  /** Bone-local anchor offset in meters. */
  offset: IAutoMovieVector3;
}
