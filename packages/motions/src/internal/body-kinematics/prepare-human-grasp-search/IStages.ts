import type { IStroke } from "./IStroke";
import type { GraspUseReader } from "./GraspUseReader";

export interface IStages {
  before?: IStroke;
  use?: { read: GraspUseReader | undefined; prepare: () => GraspUseReader };
}
