import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareBoneChannels } from "../evaluator/prepareBoneChannels";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";

/**
 * Fresh demanded bones of an already resolved person's displayed pose
 * (`HumanSegmentShown.bones`); never stores a bone map.
 */
export function preparePlacedHumanPerformanceBones(
  body: IAutoMovieMotionHumanBody,
  frame: HumanPerformanceFrameReader,
  requested?: readonly AutoMovieHumanoidBone[],
): (t: number) => IAutoMovieResolvedBones {
  const bones: IHumanPoseBones = preparePoseBones(body, requested);
  const channels: ReturnType<typeof prepareBoneChannels> =
    prepareBoneChannels(body, requested);
  return (t: number): IAutoMovieResolvedBones => bones(frame(t, channels).pose);
}
