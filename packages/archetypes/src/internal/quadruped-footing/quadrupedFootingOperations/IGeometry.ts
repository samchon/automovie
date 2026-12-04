import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

/** Source or displayed rigid model for footing verification. */
export type IGeometry = Pick<AutoMovieArchetype, "parts"> &
  Partial<Pick<AutoMovieArchetype, "convexCells">>;
