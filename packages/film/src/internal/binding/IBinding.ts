import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionSpawn,
  IAutoMovieShot,
  IAutoMovieStagingBody,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { ISourceRange } from "../edit-clock/ISourceRange";

export interface IBinding {
  readonly selection: IAutoMovieCompilerSelection<"shot">;
  readonly scene: IAutoMovieCompilerSelection<"scene">;
  readonly sceneName: string | null;
  /** What plays in the scene, or null for a scene that names a staging. */
  readonly performance: IAutoMovieCompilerSelection<"performance"> | null;
  /** The staging of the scene, or null for a scene that names a performance. */
  readonly staging: IBinding.IStaging | null;
  readonly environment: IAutoMovieCompilerSelection<"environment"> | null;
  /** The performers of a performance, or every body of a staging. */
  readonly performers: readonly string[];
  readonly props: readonly string[];
  readonly models: readonly {
    readonly id: string;
    readonly selection: IAutoMovieCompilerSelection<IBinding.Subject>;
  }[];
  readonly shot: IAutoMovieCompilerQueryContext.IData<Omit<IAutoMovieShot, "scene">>;
  readonly range: ISourceRange;
}

export namespace IBinding {
  /** Every family of declaration that a performance can spawn. */
  export type Subject = Exclude<IAutoMovieMotionSpawn["subject"]["type"], "reference">;

  /** What film reads of a staging beside its compilation. */
  export interface IStaging {
    readonly selection: IAutoMovieCompilerSelection<"staging">;
    readonly tolerance: IAutoMovieTolerance;
    /** The placement of the environment that a body stands for, by the id of the body. */
    readonly replaces: ReadonlyMap<string, IAutoMovieStagingBody.IPlacement>;
  }
}
