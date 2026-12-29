import type {
  IAutoMovieEnvironmentBuiltInContent,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentPassage,
} from "@automovie/interface";

import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import type { IEnvironmentKind } from "./IEnvironmentKind";

type BuiltinType = (
  | IAutoMovieEnvironmentBuiltInContent
  | IAutoMovieEnvironmentPassage
)["type"];

/** The traits of a built-in content kind by its type, or `undefined` for an external kind. */
export function environmentKind(
  type: IAutoMovieEnvironmentEntry["content"]["type"],
): IEnvironmentKind<IAutoMovieEnvironmentEntry["content"]> | undefined {
  if (!Object.hasOwn(ENVIRONMENT_KINDS, type)) return undefined;
  return ENVIRONMENT_KINDS[type as BuiltinType] as IEnvironmentKind<
    IAutoMovieEnvironmentEntry["content"]
  >;
}
