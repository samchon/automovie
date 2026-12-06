import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SHIELD_ROUND_SOURCE } from "./SHIELD_ROUND_SOURCE";
import type { AutoMovieArchetypeShield } from "../../weapons/AutoMovieArchetypeShield";

/** The band of each shield's free dimension, by kind. */
export const SHIELD_BANDS: Readonly<
  Record<AutoMovieArchetypeShield.Kind, Readonly<Partial<Record<AutoMovieArchetypeShield.Dimension, IAutoMovieArchetypeBand>>>>
> = {
  buckler: {},
  round: {
    diameter: AutoMovieArchetypeBand.metres(
      0.75,
      0.9,
      SHIELD_ROUND_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3.5,
      5,
      "a plank round shield with its boss, not read at a source",
      true,
    ),
  },
  strapped: {
    diameter: AutoMovieArchetypeBand.metres(
      0.72,
      0.92,
      "Authored virtual stage scale.",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.35,
      0.55,
      "Nominal foam mass for virtual staging.",
      true,
    ),
  },
};
