import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type { IAutoMovieRandom } from "@automovie/interface";

import type { IHumanHairDraws } from "./IHumanHairDraws";

/**
 * Draw the distributions CharBaby's brow image takes from NumPy.
 *
 * - Normal: the transform of Box and Muller, 1958,
 *   doi:10.1214/aoms/1177706645. NumPy samples the same distribution by
 *   another method.
 * - Beta: a ratio of two gamma draws, as `random_beta` in NumPy's
 *   numpy/random/src/distributions/distributions.c (BSD-3-Clause) takes it for
 *   shapes above one.
 * - Gamma: Marsaglia and Tsang, 2000, doi:10.1145/358407.358414, as
 *   `random_standard_gamma` in the same file.
 *
 * @param seed Sixteen hexadecimal digits, as `deriveSeed` returns.
 */
export function createHumanHairDraws(seed: string): IHumanHairDraws {
  const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(seed);
  let next: number = 0;

  function unit(): number {
    return random.float(next++);
  }

  function gauss(): number {
    // One minus a draw below one keeps the logarithm finite.
    const radius: number = Math.sqrt(-2 * Math.log(1 - unit()));
    return radius * Math.cos(2 * Math.PI * unit());
  }

  function gamma(shape: number): number {
    const b: number = shape - 1 / 3;
    const c: number = 1 / Math.sqrt(9 * b);
    for (;;) {
      let x: number = gauss();
      while (1 + c * x <= 0) x = gauss();
      const root: number = 1 + c * x;
      const v: number = root * root * root;
      const u: number = unit();
      if (u < 1 - 0.0331 * x * x * x * x) return b * v;
      if (Math.log(u) < 0.5 * x * x + b * (1 - v + Math.log(v))) return b * v;
    }
  }

  return {
    uniform(low: number, high: number): number {
      return low + (high - low) * unit();
    },
    normal(mean: number, deviation: number): number {
      return mean + deviation * gauss();
    },
    beta(a: number, b: number): number {
      const first: number = gamma(a);
      return first / (first + gamma(b));
    },
  };
}
