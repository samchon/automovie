import type { IAutoMovieCompilerQueryContext, IAutoMovieCompilerSelection, IAutoMovieShot } from "@automovie/interface";

import type { ISourceRange } from "../edit-clock/ISourceRange";

export interface IBinding {
  readonly selection: IAutoMovieCompilerSelection<"shot">;
  readonly scene: IAutoMovieCompilerSelection<"scene">;
  readonly sceneName: string | null;
  readonly performance: IAutoMovieCompilerSelection<"performance">;
  readonly environment: IAutoMovieCompilerSelection<"environment"> | null;
  readonly performers: readonly string[];
  readonly props: readonly string[];
  readonly shot: IAutoMovieCompilerQueryContext.IData<Omit<IAutoMovieShot, "scene">>;
  readonly range: ISourceRange;
}
