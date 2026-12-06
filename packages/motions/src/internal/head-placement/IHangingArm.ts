import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieQuaternion } from "@automovie/interface";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareClearedHumanArm } from "../arm-clearance/HumanArmClearance";

export interface IHangingArm {
  side: AutoMovieHumanSide;
  bone: AutoMovieHumanoidBone;
  index: number;
  parent: AutoMovieHumanoidBone;
  restInverse: IAutoMovieQuaternion;
  decompose: ReturnType<typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation>;
  angles: ReturnType<typeof prepareHumanArmAnglesAngles>;
  clear: ReturnType<ReturnType<typeof prepareClearedHumanArm>>;
}
