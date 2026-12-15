import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";
import type { GraspUseReader } from "./GraspUseReader";
import type { IStroke } from "./IStroke";

export interface IStages {
  /** Take the nearest closed grasp holding its entire carry within this miss. */
  carryTolerance?: number;
  /** Front (0), reachable (1), then all remaining placements (absent). */
  carryTier?: ReadonlyMap<IHumanGraspPlacement, number>;
  /** A single judged key bounds the required measure of the whole stroke. */
  worstKey?: true;
  /** Internal grip and tool judges read only the fitted hand's world frame. */
  handJudge?: true;
  /** Fixed unjudged lift at this posture and bend, before any use or demand. */
  lift?: (
    wrist: IAutoMovieMotionHumanHand.IWrist,
    shown: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanHand.IWrist;
  before?: IStroke;
  use?: { read: GraspUseReader | undefined; prepare: () => GraspUseReader };
}
