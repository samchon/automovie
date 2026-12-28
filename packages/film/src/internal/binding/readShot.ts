import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieFilmShotKey,
  IAutoMovieShot,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import type { IFilmResult } from "./IFilmResult";
import { projectShot } from "./projectShot";

/** Read a shot and everything that its scene names, before the scene is compiled. */
export function readShot(
  request: Pick<IAutoMovieCompilerRequest, "run">,
  input: string | IAutoMovieFilmShotKey | IAutoMovieShot | IAutoMovieCompilerSelection<"shot">,
  mode: "full" | "clock" = "full",
): IFilmResult<IBinding.IProjected, IBinding.IProjected | null> {
  const selection: IAutoMovieCompilerSelection<"shot"> = typeof input === "string"
    ? { target: "shot", id: input }
    : "target" in input
      ? input
      : input.type === "shot"
        ? { target: "shot", id: input.id }
        : { target: "shot", id: input.shotId, scope: input.scope ?? [] };
  return request.run<IBinding.IProjected, AutoMovieFilmFindingKind, IBinding.IProjected | null>(
    { selection },
    (context: IAutoMovieCompilerQueryContext) =>
      projectShot(context, selection, mode),
  );
}
