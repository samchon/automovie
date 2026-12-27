import { AutoMovieGeometryRandom } from "@automovie/geometry";

/**
 * An unsigned 32-bit seed of its own for each list of names.
 *
 * @param names What the pattern belongs to, from the person inward.
 */
export function deriveHumanSeed(person: string, ...names: string[]): number {
  return Number.parseInt(
    AutoMovieGeometryRandom.deriveSeed(person, ...names).slice(0, 8),
    16,
  );
}
