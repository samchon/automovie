import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";
import type { AutoMovieKinematicsPathTiming } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { IWay } from "./IWay";

/**
 * Bound the time between both ends of each way whose limits are known.
 *
 * A limit of a rig is named as the one that asks for it, so a contradiction with a
 * declared second names both.
 *
 * @param keeps Whether the speed stated at the end of a way bounds its time from above.
 */
export function boundWays(
  staging: IAutoMovieResolvedStaging,
  ways: readonly IWay[],
  keeps: (way: IWay) => boolean,
): readonly IAskedDuration[] {
  return ways.flatMap((way): readonly IAskedDuration[] => {
    if (way.shortest === null) return [];
    const { shortest } = way;
    const { from, to, address }: IAutoMovieResolvedStatement = staging.statements[way.statement]!;
    const binding: AutoMovieKinematicsPathTiming.ILimited | undefined = shortest.limited[0];
    const limit: IAutoMovieStagingOpponentLimit | null = binding === undefined ? null : way.along[binding.track]!.limit;
    return [
      {
        statement: way.statement,
        bound: {
          from,
          to,
          least: shortest.least,
          most: keeps(way) ? (shortest.most ?? Infinity) : Infinity,
          prefers: null,
          statement: limit === null ? address : null,
          limit,
        },
      },
    ];
  });
}
