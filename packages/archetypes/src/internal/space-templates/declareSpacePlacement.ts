import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMoviePart,
  IAutoMoviePartFrame,
  IAutoMoviePartPlacement,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { asPartUse } from "./asPartUse";

/** Declare one named part occurrence positioned in a space's local frame. */
export function declareSpacePlacement(
  name: string,
  use: IAutoMoviePart | IAutoMovieCompilerReference<"part-model"> | IAutoMoviePartUse,
  frame: IAutoMoviePartFrame,
  location?: IAutoMovieCompilerLocation,
): IAutoMoviePartPlacement {
  const bound: IAutoMoviePartUse = asPartUse(use);
  return location !== undefined
    ? { name, use: bound, frame, location }
    : { name, use: bound, frame };
}
