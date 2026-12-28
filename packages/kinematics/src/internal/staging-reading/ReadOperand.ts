import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { IDrawOrigin } from "./IDrawOrigin";

/** Gives the plain number of a quantity at its place, or `null` with the fault in the report. */
export type ReadOperand = (
  value: IAutoMovieStagingNumber,
  segments: Reading.ReadingPath,
  origin?: IDrawOrigin,
) => number | null;
