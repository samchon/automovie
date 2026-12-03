import type { IAutoMovieSoftColliderBodyCapsule } from "./IAutoMovieSoftColliderBodyCapsule";
import type { IAutoMovieSoftColliderBox } from "./IAutoMovieSoftColliderBox";
import type { IAutoMovieSoftColliderPlane } from "./IAutoMovieSoftColliderPlane";
import type { IAutoMovieSoftColliderSphere } from "./IAutoMovieSoftColliderSphere";

/**
 * One volume the panel is kept out of.
 *
 * Static colliders are stated in world space beside the rest mesh rather than
 * pulled from the building graph. The body-capsule arm instead names
 * actor-local bone endpoints that the wearable resolver places from supplied
 * world poses.
 */
export type IAutoMovieSoftCollider =
  | IAutoMovieSoftColliderPlane
  | IAutoMovieSoftColliderSphere
  | IAutoMovieSoftColliderBox
  | IAutoMovieSoftColliderBodyCapsule;
