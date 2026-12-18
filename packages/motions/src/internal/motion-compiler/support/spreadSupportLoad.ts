import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";

/**
 * The places where the centre of mass can stand over loaded supports.
 *
 * A body at rest over level supports stands at the mean of its contact points
 * weighted by what each carries, so a support that carries a stated share holds
 * the centre at that share of one of its points and the others at the rest of
 * one of theirs. The sums over every choice of points span the region. With no
 * stated share it is the support polygon.
 *
 * Bretl and Lall 2008 (IEEE Trans Robot 24:794) derive the region from the same
 * equilibrium; a fixed vertical share on level ground makes it a sum of scaled
 * polygons.
 *
 * @param free The points of the supports that share the rest of the weight.
 * @param loaded Each loaded support's share and its points.
 * @returns The region's points; `undefined` when the stated shares cannot add up
 *   to the whole weight.
 */
export function spreadSupportLoad(
  free: readonly IAutoMovieVector3[],
  loaded: readonly ILoadedSupport[],
): readonly IAutoMovieVector3[] | undefined {
  if (loaded.length === 0) return free;
  const rest: number =
    1 - loaded.reduce((sum: number, { share }): number => sum + share, 0);
  if (rest < -SLACK || (free.length === 0 && rest > SLACK)) return undefined;
  const patches: readonly ILoadedSupport[] =
    rest > SLACK ? [...loaded, { share: rest, points: free }] : loaded;
  return patches.reduce(
    (
      sums: readonly IAutoMovieVector3[],
      { share, points }: ILoadedSupport,
    ): readonly IAutoMovieVector3[] =>
      sums.flatMap((sum: IAutoMovieVector3): IAutoMovieVector3[] =>
        points.map(
          (point: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieCoreVector3.addScaled(sum, point, share),
        ),
      ),
    [ZERO],
  );
}

/** A support that carries a stated share of the body's weight. */
interface ILoadedSupport {
  /** The share of the body's weight. */
  share: number;

  /** The points it bears at, world metres. */
  points: readonly IAutoMovieVector3[];
}

/** Rounding left in a sum of shares. */
const SLACK: number = 1e-9;
