import type { IAutoMovieEnvironmentEntry } from "@automovie/interface";

import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import type { IEnvironmentKind } from "./IEnvironmentKind";

/** The traits of a built-in content kind by its type. */
export function environmentKind(
  type: IAutoMovieEnvironmentEntry["content"]["type"],
): IEnvironmentKind<IAutoMovieEnvironmentEntry["content"]> {
  return ENVIRONMENT_KINDS[type] as IEnvironmentKind<IAutoMovieEnvironmentEntry["content"]>;
}
