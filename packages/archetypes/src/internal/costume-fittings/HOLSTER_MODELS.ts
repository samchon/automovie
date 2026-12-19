import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

/**
 * Each kind's rides whole, the default first: mid-ride puts the pistol's butt
 * level with the belt, low and high ride about 1.5 in lower and higher
 * (Safariland, Holster Ride Options,
 * https://inside.safariland.com/education/holster-ride-options/).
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
