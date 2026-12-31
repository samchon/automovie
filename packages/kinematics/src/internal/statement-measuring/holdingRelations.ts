import type { AutoMovieCompilerSide, IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { prepareRelations } from "./prepareRelations";

/**
 * The relations that hold at one second, each with the share of the place of `b` that `a`
 * gives.
 *
 * Where a relation states no share, a body that is fixed or the world gives all of it. Else
 * each side gives the half, so either one is carried with the other.
 */
export function holdingRelations(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  return prepareRelations(staging, seconds)(second, side);
}
