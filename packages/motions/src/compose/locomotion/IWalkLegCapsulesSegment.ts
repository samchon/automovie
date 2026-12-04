import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../../internal/collider-placement/IHumanColliderPlacementPlaced";
import type { IWalkLegCapsulesCapsule } from "./IWalkLegCapsulesCapsule";

/*
 * One leg segment.
 */
export interface IWalkLegCapsulesSegment {
  /*
   * Its bone.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * Its bone's index among the resolved bones.
   */
  index: number;

  /*
   * Its index among the audit model's parts.
   */
  part: number | undefined;

  /*
   * Its bounding capsule at rest.
   */
  capsule: IWalkLegCapsulesCapsule | undefined;

  /*
   * Its colliders' placement on the posed bones
   * (`prepareHumanCollidersPlaced`).
   */
  placed: (bones: IAutoMovieResolvedBones) => IHumanColliderPlacementPlaced[];
}
