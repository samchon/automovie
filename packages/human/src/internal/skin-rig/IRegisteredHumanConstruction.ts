import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";

export interface IRegisteredHumanConstruction {
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  readonly bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];
  // Original row numbers index the material chart until skin compaction.
  readonly mesh: IAutoMovieConstructionRealization.IMesh;
  readonly loops?: Readonly<Record<string, Int32Array>>;
  readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  readonly options: IPrepareHumanSkinOptions;
}

export namespace IRegisteredHumanConstruction {
  /** Preserve the source precision without retaining millions of boxed chart entries. */
  export interface IPacked extends Omit<IRegisteredHumanConstruction, "mesh"> {
    readonly mesh: {
      readonly positions: Float64Array;
      readonly indices: Uint32Array;
      readonly coordinates: Float64Array;
      readonly owners: IRegisteredHumanConstruction["mesh"]["owners"];
    };
  }
}
