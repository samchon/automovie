import type {
  IAutoMovieBuildup,
  IAutoMovieBuildupState,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBuildup } from "./prepareBuildup";

/** Resolve one stage of an authored build-up. */
export function resolveBuildup(
  buildup: IAutoMovieBuildup,
  stage: string,
): IAutoMovieResult<IAutoMovieBuildupState, IAutoMovieConstraintError, null> {
  const prepared: ReturnType<typeof prepareBuildup> = prepareBuildup(buildup);
  return prepared.success ? prepared.value.at(stage) : prepared;
}
