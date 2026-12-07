import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlacedHumanArmColliders } from "../../arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryShapeOwnersOwner } from "../clearance/HumanArmTrajectoryShapeOwnersOwner";
import type { IHumanArmTrajectoryLinksLink } from "../kinematics/IHumanArmTrajectoryLinksLink";

/**
 * What a waypoint fixes of one arm's crossing of the other.
 */
export interface ICrossingArm {
  frame: IAutoMovieMotionHumanArmGeometry.IFrame;
  place: (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ) => IPlacedHumanArmColliders;
  owners: readonly HumanArmTrajectoryShapeOwnersOwner[];
  bounds: readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[];
  centres: (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ) => readonly IAutoMovieVector3[];
  links: (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    colliders?: IPlacedHumanArmColliders,
  ) => IHumanArmTrajectoryLinksLink[];
}
