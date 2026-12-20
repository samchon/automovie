import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type { IAutoMovieRandom } from "@automovie/interface";

/**
 * Order guides so that every leading share of them covers the whole scalp.
 *
 * TressFX draws a leading share of its strands at a distance, and its exporter
 * shuffles them first for that (tool/Maya/TressFX_Exporter.py, lines 945 to 948
 * at ba0bdacd, MIT). Root sites run from the crown outward, so an unshuffled
 * share would leave the sides bare. A seeded Fisher-Yates shuffle repeats the
 * same order for the same count, and a smaller share is always part of a larger
 * one.
 *
 * @param count Number of guides.
 * @returns Every guide index once.
 */
export function orderHumanHairGuides(count: number): Uint32Array {
  const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed("scalp-hair", "detail"),
  );
  const order: Uint32Array = Uint32Array.from(
    { length: count },
    (_: unknown, i: number): number => i,
  );
  for (let i: number = count - 1; i > 0; --i) {
    const j: number = Math.floor(random.float(i) * (i + 1));
    const held: number = order[i]!;
    order[i] = order[j]!;
    order[j] = held;
  }
  return order;
}
