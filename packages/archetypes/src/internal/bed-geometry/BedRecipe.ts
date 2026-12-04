import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import { BED_BANDS } from "../../furniture/constants/BED_BANDS";

/*
 * The recipe values AutoMovieArchetypeBed publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/* Metres for bed geometry and kilograms for empty model mass. */
const UNITS: Readonly<
  Record<AutoMovieArchetypeBed.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  length: "m",
  height: "m",
  thickness: "m",
  overallLength: "m",
  overallWidth: "m",
  litter: "m",
  rail: "m",
  gap: "m",
  clearance: "m",
  mass: "kg",
};

/*
 * Band dimensions by saved kind. The loose-mattress catalogue owns its width and length.
 */
const BANDS: Readonly<
  Record<
    AutoMovieArchetypeBed.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeBed.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = BED_BANDS;

export const BedRecipe = {
  UNITS,
  BANDS,
} as const;
