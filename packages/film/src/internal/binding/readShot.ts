import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieFilmShotKey,
  IAutoMovieShot,
} from "@automovie/interface";

import type { IBindCache } from "./IBindCache";
import type { IBinding } from "./IBinding";
import type { IFilmResult } from "./IFilmResult";
import { eachOwner } from "./eachOwner";
import { projectShot } from "./projectShot";

/** Read a shot and everything that its scene names, before the scene is compiled. */
export function readShot(
  request: Pick<IAutoMovieCompilerRequest, "run">,
  input: string | IAutoMovieFilmShotKey | IAutoMovieShot | IAutoMovieCompilerSelection<"shot">,
  mode: "full" | "clock" | "events" = "full",
  cache?: IBindCache,
): IFilmResult<IBinding.IProjected, IBinding.IProjected | null> {
  const selection: IAutoMovieCompilerSelection<"shot"> = typeof input === "string"
    ? { target: "shot", id: input }
    : "target" in input
      ? input
      : input.type === "shot"
        ? { target: "shot", id: input.id }
        : { target: "shot", id: input.shotId, scope: input.scope ?? [] };
  const shotKey: string | undefined =
    cache === undefined
      ? undefined
      : `${mode}\0${JSON.stringify(eachOwner(selection))}`;
  const cached = shotKey === undefined ? undefined : cache?.shots.get(shotKey);
  if (cached !== undefined) return cached;
  const read = () => request.run<IBinding.IProjected, AutoMovieFilmFindingKind, IBinding.IProjected | null>(
    { selection },
    (context: IAutoMovieCompilerQueryContext) =>
      projectShot(context, selection, mode, cache),
  );
  const result = cache?.capture ? cache.capture(read) : read();
  if (shotKey !== undefined) cache?.shots.set(shotKey, result);
  return result;
}
