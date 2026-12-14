import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareClearedHumanArm } from "../arm-clearance/HumanArmClearance";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";

export interface IHangingArm {
  side: AutoMovieHumanSide;
  bone: AutoMovieHumanoidBone;
  index: number;
  parent: AutoMovieHumanoidBone;
  restInverse: IAutoMovieQuaternion;
  decompose: ReturnType<typeof AutoMovieCoreKinematics.prepareDecomposeJointRotation>;
  angles: ReturnType<typeof prepareHumanArmAnglesAngles>;
  clear: ReturnType<ReturnType<typeof prepareClearedHumanArm>>;
}
