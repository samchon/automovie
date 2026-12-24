import type {
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

/** What a prepared module exports. */
export type IMotionModule =
  | IMotionModule.IStaging
  | IMotionModule.IPerformance
  | IMotionModule.IValue;
export namespace IMotionModule {
  /** A staging, compiled into motion that can be read at any second. */
  export interface IStaging {
    readonly type: "staging";
    readonly declarations: readonly IAutoMovieDeclaration[];
    readonly staging: IAutoMovieCompilerStaging.IRequest["staging"];
  }

  /** A performance, recorded at the requested rates. */
  export interface IPerformance {
    readonly type: "performance";
    readonly declarations: readonly IAutoMovieDeclaration[];
    readonly performance: string;
    readonly rates: readonly IAutoMovieProductionFrameRate[];
  }

  /** Any other plain value, given to the page as it is. */
  export interface IValue {
    readonly type: "value";
    readonly value: unknown;
  }
}
