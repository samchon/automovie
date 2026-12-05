import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IHumanArmTrajectoryLinksLink } from "./IHumanArmTrajectoryLinksLink";

/** One placement's link geometry in its original frame. */
export interface IHumanArmTrajectoryLinksPlacement {
  frame: IAutoMovieMotionHumanArmGeometry.IFrame;
  links: IHumanArmTrajectoryLinksLink[];
}
