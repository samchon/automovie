import type { IAutoMovieEnvironmentEntry } from "@automovie/interface";

import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import type { IEnvironmentKind } from "./IEnvironmentKind";

type BuiltinType = IAutoMovieEnvironmentEntry["content"]["type"];

/**
 * Resolve an environment content kind in one O(1) lookup across an optional
 * per-request registry (`extraKinds`) and the built-in `ENVIRONMENT_KINDS` table (#8827).
 */
export function resolveEnvironmentKind(
  type: string,
  extraKinds?: ReadonlyMap<string, IEnvironmentKind<unknown>>,
): IEnvironmentKind<IAutoMovieEnvironmentEntry["content"]> | undefined {
  if (extraKinds !== undefined) {
    const registered = extraKinds.get(type);
    if (registered !== undefined) {
      return registered as IEnvironmentKind<IAutoMovieEnvironmentEntry["content"]>;
    }
  }
  return ENVIRONMENT_KINDS[type as BuiltinType] as
    | IEnvironmentKind<IAutoMovieEnvironmentEntry["content"]>
    | undefined;
}
