import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeFireRing } from "../../nature/AutoMovieArchetypeFireRing";
import { FIRE_RING_RING } from "./FIRE_RING_RING";

/** The band of each free dimension, by kind. */
export const FIRE_RING_BANDS: Readonly<
  Record<AutoMovieArchetypeFireRing.Kind, Readonly<Record<AutoMovieArchetypeFireRing.Dimension, IAutoMovieArchetypeBand>>>
> = {
  campground: {
    diameter: AutoMovieArchetypeBand.metres(
      30 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      `${FIRE_RING_RING}: taking it as the outside is a choice, not a reading, and the rim reads it; the inside reading differs by twice the plate, about 9.5 mm`,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      8 * AutoMovieArchetypeUnits.INCH,
      8 * AutoMovieArchetypeUnits.INCH,
      FIRE_RING_RING,
    ),
    wall: AutoMovieArchetypeBand.metres(
      (3 / 16) * AutoMovieArchetypeUnits.INCH,
      (3 / 16) * AutoMovieArchetypeUnits.INCH,
      FIRE_RING_RING,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      42 * AutoMovieArchetypeUnits.POUND,
      42 * AutoMovieArchetypeUnits.POUND,
      FIRE_RING_RING,
    ),
  },
};
