import type { IAutoMovieInspectionError } from "../validation/IAutoMovieInspectionError";

/** A capture record that cannot supply diagnostic observations. */
export interface IAutoMovieCaptureRecordObservationError
  extends IAutoMovieInspectionError<"capture-record"> {
  /** Distinguishes missing, incomplete and unreadable observation data. */
  readonly cause: "missing" | "unfinished" | "malformed";
}
