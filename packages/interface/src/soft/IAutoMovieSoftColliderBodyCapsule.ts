import type { IAutoMovieCapsuleProxy } from "../validation/IAutoMovieCapsuleProxy";

/** Shared capsule following one actor's evaluated humanoid pose. */
export interface IAutoMovieSoftColliderBodyCapsule {
  /** Body-following capsule discriminator. */
  kind: "body-capsule";

  /** Stable collider identity within the domain. */
  id: string;

  /** Stable actor participant whose pose places the capsule. */
  actor: string;

  /** Actor-local capsule shared with body validation and contact systems. */
  capsule: IAutoMovieCapsuleProxy;
}
