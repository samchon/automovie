import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import type { IEmbedded as IHumanArmTrajectoryOverlapEmbedded } from "./IEmbedded";

export type BodyContacts = (
  mine: readonly IAutoMovieMotionHumanArmGeometry.IShape[],
  shapeBounds: (index: number) => HumanArmTrajectoryBox,
  out: IHumanArmTrajectoryOverlapEmbedded[],
  excess: IHumanArmExcess | undefined,
) => void;
