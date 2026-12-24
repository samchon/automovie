import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSelection,
  IAutoMovieShot,
  IAutoMovieStagingBody,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { ISourceRange } from "../edit-clock/ISourceRange";

export interface IBinding {
  readonly selection: IAutoMovieCompilerSelection<"shot">;
  readonly scene: IAutoMovieCompilerSelection<"scene">;
  readonly sceneName: string | null;
  /** What happens in the scene. */
  readonly staging: IBinding.IStaging;
  readonly environment: IAutoMovieCompilerSelection<"environment"> | null;
  /** Every body of the staging. */
  readonly performers: readonly string[];
  readonly models: readonly {
    readonly id: string;
    readonly selection: IAutoMovieCompilerSelection<IBinding.Subject>;
  }[];
  readonly shot: IAutoMovieCompilerQueryContext.IData<Omit<IAutoMovieShot, "scene">>;
  readonly range: ISourceRange;
}

export namespace IBinding {
  /** Every family of declaration that draws a body. */
  export type Subject = "human" | "skin" | "model" | "supplied-model" | "dressing";

  /** What film reads of a staging beside its compilation. */
  export interface IStaging {
    readonly selection: IAutoMovieCompilerSelection<"staging">;
    readonly tolerance: IAutoMovieTolerance;
    /** The placement of the environment that a body stands for, by the id of the body. */
    readonly replaces: ReadonlyMap<string, IAutoMovieStagingBody.IPlacement>;
  }
}
