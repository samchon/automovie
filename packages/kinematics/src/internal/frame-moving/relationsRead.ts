import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { readsMass } from "../least-work/readsMass";
import { activeAt } from "./activeAt";

/**
 * Numbers of what holds at a second, where one of some frames asks for it.
 *
 * Only a common mass does, because it counts what its bodies bear.
 */
export function relationsRead(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
): Iterable<number> {
  return frames.some(readsMass) ? activeAt(staging, seconds, second) : [];
}
