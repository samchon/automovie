import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";

/** A collider with the index of the scene body owning it, -1 when the binding names none. */
export interface IPhysicalSettlingCollider {
  /** The owning body index, or -1. */
  owner: number;

  /** The native collider. */
  collider: AutoMovieEngineXpbdCollider;
}
