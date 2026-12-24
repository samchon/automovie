import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";

/**
 * What a club measures where its author says nothing.
 *
 * A bat's barrel of 10 in and its sweet spot, the middle of the 5 to 6 in from
 * the tip, are in the introduction of Nathan, Smith and Russell, Studies of the
 * Torpedo Bat, ISEA 2026
 * (https://baseball.physics.illinois.edu/ISEA2026-Torpedo-v7.pdf). Its knob of 2
 * in is read off the profile plotted there in Figure 2, not a stated number. A
 * baton of 1.25 in is the one in the maker's list of the Monadnock MP24 and MP26
 * (https://www.defense-technology.com/?p=2138).
 *
 * No source states the rest, and it is authored: the knob's length, the run at
 * the tip over which a bat may narrow, and where a baton is held and strikes.
 */
export const CLUB_REFERENCE = {
  bat: {
    barrelLength: 10 * AutoMovieArchetypeUnits.INCH,
    knobDiameter: 2 * AutoMovieArchetypeUnits.INCH,
    knobLength: 0.02,
    sweet: 5.5 * AutoMovieArchetypeUnits.INCH,
    tipLength: 0.02,
  },
  baton: {
    diameter: 1.25 * AutoMovieArchetypeUnits.INCH,
    hold: 0.08,
    gripLength: 0.12,
    sweet: 0.14,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeClub.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeClub.Dimension, number>>>
  >
>;
