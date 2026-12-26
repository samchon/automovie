import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";

/**
 * What each piece measures where neither its author nor a chosen model gives a
 * figure, metres and kilograms.
 *
 * Read from a maker: the saucer's diameter, height and mass. The thickness of
 * the porcelain and a platter's cut corners are estimated.
 *
 * @reference [Rosenthal Sonetto espresso saucer 12 cm](https://www.rosenthal.de/en-gb/espresso-saucer-12-cm/10600-405234-14716.html):
 *   12 cm diameter, 1.4 cm high, 106 g.
 */
export const TABLEWARE_REFERENCE = {
  plate: { thickness: 0.004 },
  platter: { thickness: 0.004, corner: 0.02 },
  saucer: { diameter: 0.12, height: 0.014, mass: 0.106, thickness: 0.004 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeTableware.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeTableware.Dimension, number>>>
  >
>;
