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
  before?: IStroke;
  use?: { read: GraspUseReader | undefined; prepare: () => GraspUseReader };
}
