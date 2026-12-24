import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

/**
 * A holster's rides: how far above the belt the pistol's butt stands, metres.
 *
 * @reference Safariland, Holster Ride Options,
 *   https://inside.safariland.com/education/holster-ride-options/: mid-ride puts
 *   the butt even with the belt, and low and high ride about 1.5 in lower and
 *   higher.
 */
export const HOLSTER_MODELS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeHolster.Kind,
      Readonly<
        Record<
          AutoMovieArchetypeHolster.Ride,
          Readonly<
            Partial<Record<AutoMovieArchetypeHolster.Dimension, number>>
          >
        >
      >
    >
  >
> = {
  holster: {
    midRide: { ride: 0 },
    lowRide: { ride: -1.5 * AutoMovieArchetypeUnits.INCH },
    highRide: { ride: 1.5 * AutoMovieArchetypeUnits.INCH },
  },
};
