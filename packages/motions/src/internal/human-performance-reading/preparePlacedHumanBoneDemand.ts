import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareBoneChannels } from "../evaluator/prepareBoneChannels";
import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";

/** Bind the rig paths once, leaving the display and its notices to each reader. */
export function preparePlacedHumanBoneDemand(
  body: IAutoMovieMotionHumanBody,
  requested?: readonly AutoMovieHumanoidBone[],
): (
  frame: HumanPerformanceFrameReader,
) => (
  t: number,
) => IAutoMovieResolvedBones {
  const bones: IHumanPoseBones = preparePoseBones(body, requested);
  const channels: ReturnType<typeof prepareBoneChannels> =
    prepareBoneChannels(body, requested);
  return (frame: HumanPerformanceFrameReader) =>
    (t: number): IAutoMovieResolvedBones => bones(frame(t, channels).pose);
}
