import type { GraspUseReader } from "./GraspUseReader";
import type { IStroke } from "./IStroke";

export interface IStages {
  /** Take the nearest closed grasp holding its entire carry within this miss. */
  carryTolerance?: number;
  before?: IStroke;
  use?: { read: GraspUseReader | undefined; prepare: () => GraspUseReader };
}
