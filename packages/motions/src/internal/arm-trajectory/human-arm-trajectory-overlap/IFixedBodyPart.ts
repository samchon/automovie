import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";

export interface IFixedBodyPart {
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  index: number;
  box: HumanArmTrajectoryBox;
  shapeBoxes: HumanArmTrajectoryBox[];
}
