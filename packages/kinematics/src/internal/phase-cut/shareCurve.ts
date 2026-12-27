import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { relationMomentStart } from "../staging-reading/relationMomentStart";

/**
 * The stated share of a relation in the load, over an interval.
 *
 * It is `undefined` for a statement without a stated share, and `null` when no key of the
 * share ever comes.
 *
 * @param seconds The second of each moment, `Infinity` for one that never comes.
 */
export function shareCurve(
  { statement, moments }: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve | null | undefined {
  if (statement.type !== "relation" || statement.load?.type !== "share")
    return undefined;
  const { share } = statement.load;
  const first: number = relationMomentStart(statement, moments, "load");
  return AutoMovieKinematicsNumberWriting.write({
    scalar: share,
    seconds: typeof share === "number"
      ? []
      : share.keys.map((_, key) => seconds[moments[first + key]!]!),
    interval,
  });
}
