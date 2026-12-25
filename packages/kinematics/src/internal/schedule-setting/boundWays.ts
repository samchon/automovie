import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { IWay } from "../way-playing/IWay";
import type { IAskedDuration } from "./IAskedDuration";

/**
 * Bound the time between both ends of each way whose limits are known.
 *
 * A limit of a rig is named as the one that asks for it, so a contradiction with a
 * declared second names both. A speed stated at the end of a way bounds its time from above.
 */
export function boundWays(
  staging: IAutoMovieResolvedStaging,
  ways: readonly IWay[],
): readonly IAskedDuration[] {
  return ways.flatMap((way): readonly IAskedDuration[] => {
    if (way.shortest === null) return [];
    const { shortest } = way;
    const { from, to, address }: IAutoMovieResolvedStatement = staging.statements[way.statement]!;
    const limit: IAutoMovieStagingOpponentLimit | null = shortest.tight === null
      ? null
      : way.along[shortest.tight.track]!.limit;
    return [
      {
        statement: way.statement,
        bound: {
          from,
          to,
          least: shortest.least,
          most: shortest.most ?? Infinity,
          prefers: null,
          statement: limit === null ? address : null,
          limit,
        },
      },
    ];
  });
}
