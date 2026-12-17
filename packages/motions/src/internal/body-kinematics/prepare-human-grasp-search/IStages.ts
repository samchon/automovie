import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";
import type { GraspUseReader } from "./GraspUseReader";
import type { IFitted } from "./IFitted";
import type { IStroke } from "./IStroke";

export interface IStages {
  /** Resolve a material wrist against the fixed entry stance. */
  placement?: (
    wrist: IAutoMovieMotionHumanHand.IWrist,
    fit: () => IFitted,
  ) => IFitted;
  /** Take the nearest closed grasp holding its entire carry within this miss. */
  carryTolerance?: number;
  /** Lower bound in millimetres on the opening wrist's position error. */
  openingMiss?: (wrist: IAutoMovieMotionHumanHand.IWrist) => number;
  /** Front (0), reachable (1), then all remaining placements (2). */
  carryTier?: (placement: IHumanGraspPlacement) => 0 | 1 | 2;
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
