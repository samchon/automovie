import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A refused recorded camera or requested inspection view. */
export type IAutoMovieInspectionError<
  Kind extends IAutoMovieInspectionError.Kind = IAutoMovieInspectionError.Kind,
> = IAutoMovieErrorBase<"inspection", Kind>;

/** The authored inspection surface that produced the finding. */
export namespace IAutoMovieInspectionError {
  /** Invalid camera record or refused view selector. */
  export type Kind = "camera-record" | "view-request";
}
