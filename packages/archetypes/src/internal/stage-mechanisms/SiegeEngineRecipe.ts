import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_BANDS } from "../../weapons/constants/SIEGE_BANDS";

/*
 * The recipe values AutoMovieArchetypeSiegeEngine publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/* Every kind, for a caller that reads one at run time. */
const KINDS: readonly AutoMovieArchetypeSiegeEngine.Kind[] = [
  "trebuchet",
  "mangonel",
];

/* Each dimension's unit. */
const UNITS: Readonly<
  Record<
    AutoMovieArchetypeSiegeEngine.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  armLength: "m",
  shortArm: "m",
  armMass: "kg",
  counterweight: "kg",
  projectile: "kg",
  axleHeight: "m",
  frameWidth: "m",
  cocked: "degrees",
  reach: "degrees",
  release: "degrees",
  winchRadius: "m",
  winchRatio: "",
  mass: "kg",
};

/* The band of each dimension, by kind. */
const BANDS: Readonly<
  Record<
    AutoMovieArchetypeSiegeEngine.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeSiegeEngine.Dimension,
          IAutoMovieArchetypeBand
        >
      >
    >
  >
> = SIEGE_BANDS;

export const SiegeEngineRecipe = {
  KINDS,
  UNITS,
  BANDS,
} as const;
