import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** An inspection request, measurement or recorded result that could not be read. */
export type IAutoMovieInspectionError<
  Kind extends IAutoMovieInspectionError.Kind = IAutoMovieInspectionError.Kind,
> = IAutoMovieErrorBase<"inspection", Kind>;

/** The authored inspection surface that produced the finding. */
export namespace IAutoMovieInspectionError {
  /** The inspection operation that produced a finding. */
  export type Kind =
    | "camera-record"
    | "view-request"
    | "near-clip"
    | "near-surface"
    | "frame-edge"
    | "placed-pixels"
    | "capture-record"
    | "retained-root"
    | "retained-frame"
    | "delivery-decode";
}
