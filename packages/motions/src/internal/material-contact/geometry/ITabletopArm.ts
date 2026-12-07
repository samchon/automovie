import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "../../collider-placement/IHumanColliderPlacementPlaced";

export interface ITabletopArm {
  support: IAutoMovieRigidTransform;
  palm: IAutoMovieMotionHumanHand.IFrame;
  hand: `${AutoMovieHumanSide}Hand`;
  pose: IAutoMoviePose;
  segments: readonly IHumanColliderPlacementPlaced[];
}
