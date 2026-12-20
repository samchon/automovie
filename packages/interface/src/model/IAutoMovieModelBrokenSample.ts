import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";
import type { IAutoMovieModel } from "./IAutoMovieModel";

/** A null split means the hit caused no break. */
export interface IAutoMovieModelBrokenSample {
  readonly type: "broken";
  readonly split: IAutoMovieCompiledModel.ISplit | null;
  /** Present exactly when requested and the split is non-null. */
  readonly scenes?: IAutoMovieModelBrokenSample.IScenes;
}

export namespace IAutoMovieModelBrokenSample {
  /**
   * Pieces at the hit pose in the original model's coordinates. Each scene
   * has a distinct id and retains its parts, materials, mass and sites.
   */
  export interface IScenes {
    /** Null when all parts leave. */
    readonly remainder: IAutoMovieModel | null;
    /** One scene per released fragment in split order. */
    readonly fragments: readonly IAutoMovieModelBrokenSample.IFragment[];
  }

  export interface IFragment {
    /** Fragment id from the split. */
    readonly id: string;
    readonly scene: IAutoMovieModel;
  }
}
