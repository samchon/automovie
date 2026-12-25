import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSelection,
  IAutoMovieDeclaration,
  IAutoMovieShot,
  IAutoMovieShotBound,
  IAutoMovieStagingBody,
  IAutoMovieStagingContinuation,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { ISourceRange } from "../edit-clock/ISourceRange";

export interface IBinding {
  readonly selection: IAutoMovieCompilerSelection<"shot">;
  readonly scene: IAutoMovieCompilerSelection<"scene">;
  readonly sceneName: string | null;
  /** What happens in the scene. */
  readonly staging: IBinding.IStaging;
  /** The scenes that went before, the one right before it first. Empty where nothing went before. */
  readonly before: readonly IBinding.IEarlier[];
  readonly environment: IAutoMovieCompilerSelection<"environment"> | null;
  /** Every body of the staging that has a picture. */
  readonly models: readonly {
    readonly id: string;
    readonly selection: IAutoMovieCompilerSelection<IBinding.Subject>;
  }[];
  readonly shot: IAutoMovieCompilerQueryContext.IData<Omit<IAutoMovieShot, "scene">>;
  readonly range: ISourceRange;
}

export namespace IBinding {
  /** Every model-source declaration target accepted by {@link IAutoMovieCompilerModel}. */
  export type Subject = Extract<
    IAutoMovieCompilerModel.ISource,
    IAutoMovieCompilerSelection<IAutoMovieDeclaration["type"]>
  >["target"];

  /** A scene from which a later one goes on. */
  export interface IEarlier {
    readonly scene: IAutoMovieCompilerSelection<"scene">;
    readonly staging: IAutoMovieCompilerSelection<"staging">;
    /** The moment of this scene at which the later one begins. */
    readonly at: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotBound>;
  }

  /** What film reads of a staging beside its compilation. */
  export interface IStaging {
    readonly selection: IAutoMovieCompilerSelection<"staging">;
    readonly tolerance: IAutoMovieTolerance;
    /** The motion at whose state it begins, once the scenes before are compiled. Absent, nothing went before. */
    readonly continues?: IAutoMovieStagingContinuation;
    /** The placement of the environment that a body stands for, by the id of the body. */
    readonly replaces: ReadonlyMap<string, IAutoMovieStagingBody.IPlacement>;
    /** Ids of the bodies that are the environment of the scene itself. */
    readonly grounds: ReadonlySet<string>;
  }
}
