import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { HumanPerformanceFrameReader } from "./HumanPerformanceFrameReader";
import { preparePlacedHumanBoneDemand } from "./preparePlacedHumanBoneDemand";

/**
 * Fresh demanded bones of an already resolved person's displayed pose
 * (`HumanSegmentShown.bones`); never stores a bone map.
 */
export function preparePlacedHumanPerformanceBones(
  body: IAutoMovieMotionHumanBody,
  frame: HumanPerformanceFrameReader,
  requested?: readonly AutoMovieHumanoidBone[],
): (t: number) => IAutoMovieResolvedBones {
  return preparePlacedHumanBoneDemand(body, requested)(frame);
}
