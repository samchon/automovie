import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The published sizes of `CRUTCH_SOURCE`, for an author who measured no other
 * crutch: the cuff's height above the handle, the handle, the cuff's inside
 * diameter and the whole mass, metres and kilograms.
 */
export const CRUTCH_PUBLISHED = {
  rise: 9 * AutoMovieArchetypeUnits.INCH,
  handleLength: 4.25 * AutoMovieArchetypeUnits.INCH,
  handleDiameter: 1.5 * AutoMovieArchetypeUnits.INCH,
  cuffDiameter: 3.5 * AutoMovieArchetypeUnits.INCH,
  mass: 0.5528,
} as const;
