import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieSwivelSeed } from "@automovie/interface";

/**
 * Carry the swivel and twist between retained joints. At full extension
 * the two hinge solutions coincide. If the cosine rounds to one, the
 * chord cannot distinguish their lengths. Keep the bent end's branch
 * through that singular key, even when refitting later folds the limb.
 */
export function prepareSupportSeedBlend(
  from: IAutoMovieSwivelSeed,
  to: IAutoMovieSwivelSeed,
  before: number,
  after: number,
): (ratio: number) => IAutoMovieSwivelSeed {
  const swivel: number = AutoMovieCoreMath.wrapDegrees(to.swivel - from.swivel);
  const turned: number = from.twist ?? 0;
  const twist: number = (to.twist ?? 0) - turned;
  const straight: number =
    from.branch === to.branch || Math.cos(after * Math.PI / 180) === 1
      ? Infinity
      : Math.cos(before * Math.PI / 180) === 1
        ? 0
        : before / (before + after);
  return (ratio: number): IAutoMovieSwivelSeed => ({
    swivel: from.swivel + swivel * ratio,
    branch: ratio < straight ? from.branch : to.branch,
    twist: turned + twist * ratio,
  });
}
