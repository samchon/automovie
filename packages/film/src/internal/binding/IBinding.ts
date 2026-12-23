import type {
  IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieMotionSpawn, IAutoMovieShot,
} from "@automovie/interface";

import type { ISourceRange } from "../edit-clock/ISourceRange";

export interface IBinding {
  readonly selection: IAutoMovieCompilerSelection<"shot">;
  readonly scene: IAutoMovieCompilerSelection<"scene">;
  readonly sceneName: string | null;
  readonly performance: IAutoMovieCompilerSelection<"performance">;
  readonly environment: IAutoMovieCompilerSelection<"environment"> | null;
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
}
