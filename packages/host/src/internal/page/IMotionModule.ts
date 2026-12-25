import type {
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
} from "@automovie/interface";

/** What a prepared module exports. */
export type IMotionModule = IMotionModule.IStaging | IMotionModule.IValue;
export namespace IMotionModule {
  /** A staging, compiled into motion that can be read at any second. */
  export interface IStaging {
    readonly type: "staging";
    readonly declarations: readonly IAutoMovieDeclaration[];
    readonly staging: IAutoMovieCompilerStaging.IRequest["staging"];
  }

  /** Any other plain value, given to the page as it is. */
  export interface IValue {
    readonly type: "value";
    readonly value: unknown;
  }
}
