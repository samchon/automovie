import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/** Moving subject-local point driving one soft anchor. */
export type IAutoMovieSoftAnchorBinding =
  | IAutoMovieSoftAnchorBinding.INode
  | IAutoMovieSoftAnchorBinding.IActorBone;

/** Named shapes of `IAutoMovieSoftAnchorBinding`. */
export namespace IAutoMovieSoftAnchorBinding {
  /** The `kind: "node"` variant of `IAutoMovieSoftAnchorBinding`. */
  export interface INode {
    /** Bind to a production scene node. */
    kind: "node";

    /** Stable scene-node identity. */
    node: string;

    /** Node-local anchor offset in meters. */
    offset: IAutoMovieVector3;
  }

  /** The `kind: "actor-bone"` variant of `IAutoMovieSoftAnchorBinding`. */
  export interface IActorBone {
    /** Bind to a humanoid bone on an actor. */
    kind: "actor-bone";

    /** Stable actor participant identity. */
    actor: string;

    /** Humanoid bone that owns the local point. */
    bone: AutoMovieHumanoidBone;

    /** Bone-local anchor offset in meters. */
    offset: IAutoMovieVector3;
  }
}
