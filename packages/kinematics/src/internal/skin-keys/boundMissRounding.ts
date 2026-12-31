import type { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

type Miss = ReturnType<typeof AutoMovieGeometrySkinKeys.prepareMiss>;

/** What a skin without any displacement shows. */
const NOTHING: Parameters<Miss>[0] = {
  corrected: new Float64Array(0),
  unit: 0,
  vertices: new Int32Array(0),
  shifts: new Float64Array(0),
};

/**
 * Bound what `AutoMovieGeometrySkinKeys.prepareMiss` measures by rounding alone between a surface and the line from
 * it to itself, at any share of the way.
 *
 * The measure weighs a displacement of a vertex by the share, by the rest of it and by one, and adds the three. With
 * a correction `c` and a shift `s`, the products and the sums round by less than `8 u (|c| + |s|)` in all, where
 * `u = Number.EPSILON / 2` is the unit roundoff. The quotient with the limit and the root add a few `u` of that. Twice
 * the first number covers both.
 *
 * @param miss The measure.
 * @param surface The surface as it was solved.
 * @returns The bound in the unit of the measure.
 */
export function boundMissRounding(miss: Miss, surface: Parameters<Miss>[0]): number {
  const { corrected, unit, vertices, shifts } = surface;
  // The greatest of the sums is at most the sum of the greatest ones.
  const size: number = miss(NOTHING, NOTHING, 0, { ...NOTHING, corrected, unit }) +
    miss(NOTHING, NOTHING, 0, { ...NOTHING, vertices, shifts });
  return 8 * Number.EPSILON * size;
}
