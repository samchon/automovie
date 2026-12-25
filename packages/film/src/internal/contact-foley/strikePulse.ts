import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieEventSound } from "@automovie/interface";

/**
 * The force of a strike on each sample of the contact, as shares of its impulse
 * that add up to one: `1 − cos(2πt / T)` over the contact time `T`. A strike that
 * declares none, or is shorter than a sample, is one sample.
 *
 * @reference van den Doel, Kry and Pai 2001, "FoleyAutomatic: physically-based
 * sound effects for interactive simulation and animation", the force of a hard impact:
 * https://www.cs.mcgill.ca/~kry/pubs/foleyautomatic/foleyautomatic.pdf
 */
export function strikePulse(
  strike: IAutoMovieEventSound.IStrike | undefined,
  sampleRate: number,
): Float64Array {
  const count: number = Math.max(
    1,
    Math.round((strike?.seconds ?? 0) * sampleRate),
  );
  return Float64Array.from(
    { length: count },
    (_: unknown, index: number): number =>
      count === 1
        ? 1
        : (1 - AutoMovieGeometryMath.cos((2 * Math.PI * (index + 0.5)) / count)) /
          count,
  );
}
