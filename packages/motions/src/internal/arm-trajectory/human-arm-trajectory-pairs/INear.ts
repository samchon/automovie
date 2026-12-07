import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareFixedArmCollisionSolid,
  prepareHumanArmShapeGap,
} from "../../arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";

/**
 * A shape near an arm at a waypoint, with what its readings are prepared by.
 */
export interface INear {
  index: number;
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  box: (p: IAutoMovieVector3) => number;
  bounds: HumanArmTrajectoryBox | undefined;
  solid: ReturnType<typeof prepareFixedArmCollisionSolid> | undefined;
  query: ReturnType<typeof prepareHumanArmShapeGap>;
}
