import type { IAutoMovieHumanFootFrame } from "@automovie/interface";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function expected(
  stature: number,
  sex: number,
  scale: number,
): IAutoMovieHumanFootFrame.IDimensions {
  const e = AutoMovieHumanFootPrior.PRIOR.expected;
  const men: number = Math.min(1, Math.max(0, (1 - sex) / 2));
  function mix(pair: readonly [number, number]): number {
    return pair[0] + (pair[1] - pair[0]) * men;
  }
  const length: number = mix(e.length) * stature;
  return {
    length: length * scale,
    breadth: mix(e.breadth) * length * scale,
    ankle:
      mix([
        e.ankle[0][0] + e.ankle[0][1] * stature,
        e.ankle[1][0] + e.ankle[1][1] * stature,
      ]) * scale,
  };
}
