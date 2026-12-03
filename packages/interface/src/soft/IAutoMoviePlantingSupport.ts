import type { IAutoMoviePlantingSupportBoundary } from "./IAutoMoviePlantingSupportBoundary";
import type { IAutoMoviePlantingSupportElement } from "./IAutoMoviePlantingSupportElement";
import type { IAutoMoviePlantingSupportSurface } from "./IAutoMoviePlantingSupportSurface";

/**
 * What a planting is carried by.
 *
 * Every arm cites an existing stable id of the built environment rather than
 * restating geometry: the building graph owns spaces, elements, boundaries and
 * support patches. The binding validator resolves these references; this record
 * does not itself reposition a planting when support geometry changes.
 */
export type IAutoMoviePlantingSupport =
  | IAutoMoviePlantingSupportSurface
  | IAutoMoviePlantingSupportElement
  | IAutoMoviePlantingSupportBoundary;
