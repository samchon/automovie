import type { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";
import type {
  IAutoMoviePartPlacement,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { asPartUse } from "./asPartUse";

/** Declare one named part occurrence positioned in a space's local frame. */
export function declareSpacePlacement(
  { name, use, frame, location }: AutoMovieEnvironmentSite.IPlacement,
): IAutoMoviePartPlacement {
  const bound: IAutoMoviePartUse = asPartUse(use);
  return location !== undefined
    ? { name, use: bound, frame, location }
    : { name, use: bound, frame };
}
