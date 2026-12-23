import type { IAutoMovieCapsuleProxy } from "../validation/IAutoMovieCapsuleProxy";

/**
 * Shared capsule following one actor's evaluated humanoid pose.
 *
 * @todo Waits for the engine to give the frame of any joint to a soft body.
 *   Then that frame replaces the bone here.
 */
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
