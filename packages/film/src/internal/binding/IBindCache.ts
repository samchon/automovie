import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSelection,
  IAutoMovieScene,
  IAutoMovieShotBound,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import type { IFilmResult } from "./IFilmResult";

/**
 * Per-`bindEdit` request cache sharing pure shot, staging and continuation
 * projections across one immutable compiler snapshot.
 */
export interface IBindCache {
  /** Keep a shared projection's reads with the value reused by later shots. */
  readonly capture?: <T extends object>(read: () => T, owner?: (value: T) => object) => T;
  readonly shots: Map<
    string,
    IFilmResult<IBinding.IProjected, IBinding.IProjected | null>
  >;
  readonly stagings: Map<
    string,
    Pick<IBinding.IProjected, "staging" | "models">
  >;
  readonly sceneSteps: Map<string, IBindCache.ISceneStep>;
  readonly acyclicChains: Map<string, IBindCache.IAcyclicChain>;
}

export namespace IBindCache {
  /** Single resolved continuation edge read once per scene. */
  export type ISceneStep =
    | { readonly kind: "none" }
    | {
        readonly kind: "missing";
        readonly target: IAutoMovieCompilerSelection<"scene" | "staging">;
        readonly extraSegment?: "staging";
      }
    | {
        readonly kind: "link";
        readonly key: string;
        readonly scene: IAutoMovieCompilerSelection<"scene">;
        readonly member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieScene>;
        readonly staging: IAutoMovieCompilerSelection<"staging">;
        readonly at: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>;
      };

  /** Missing predecessor tail carried along an acyclic continuation chain. */
  export interface IMissingTail {
    readonly target: IAutoMovieCompilerSelection<"scene" | "staging">;
    readonly extraSegment?: "staging";
    readonly hops: number;
  }

  /** Cached acyclic scene prefix node and optional missing tail. */
  export interface IAcyclicChain {
    readonly node: IBinding.IEarlierNode;
    readonly fault: IMissingTail | null;
  }
}
