import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";

export interface IRegisteredHumanConstruction {
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  readonly bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];
  // Original row numbers index the material chart until skin compaction.
  readonly mesh: IAutoMovieConstructionRealization.IMesh;
  readonly loops?: Readonly<Record<string, Int32Array>>;
  readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  readonly options: IPrepareHumanSkinOptions;
}
