import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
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
  return (t: number): IAutoMovieResolvedBones => bones(frame(t).pose);
}
