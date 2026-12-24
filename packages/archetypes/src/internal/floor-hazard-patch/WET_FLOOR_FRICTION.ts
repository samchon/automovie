import type { IAutoMovieModelFriction } from "@automovie/interface";

/**
 * Friction of a rubber sole or tire on wet concrete.
 *
 * Polished tile, oil and ice are not in it.
 *
 * @reference OpenStax, College Physics 2e, section 5.1, Table 5.1,
 *   https://openstax.org/books/college-physics-2e/pages/5-1-friction: the row
 *   "Rubber on wet concrete", taken unchanged.
 */
export const WET_FLOOR_FRICTION: readonly IAutoMovieModelFriction[] = [
  {
    against: "rubber",
    static: 0.7,
    kinetic: 0.5,
    source:
      "OpenStax, College Physics 2e, Table 5.1: rubber on wet concrete, no other floor.",
  },
];
