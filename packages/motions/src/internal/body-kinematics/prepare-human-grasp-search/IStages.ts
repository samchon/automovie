import type { GraspUseReader } from "./GraspUseReader";
import type { IStroke } from "./IStroke";

export interface IStages {
  before?: IStroke;
  use?: { read: GraspUseReader | undefined; prepare: () => GraspUseReader };
}
