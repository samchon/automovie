import type { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";

/** A collider with the index of the scene body owning it, -1 when the binding names none. */
export interface IPhysicalSettlingCollider {
  /** The owning body index, or -1. */
  owner: number;

  /** The native collider. */
  collider: AutoMovieCoreXpbdCollider;

  /**
   * The collider's place in the world's creation order, which indexes a
   * substep's bounds table; a collider handle is not that place.
   */
  index: number;
}
