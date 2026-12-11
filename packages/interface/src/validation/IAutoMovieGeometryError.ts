import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A geometric operation could not realize its input. */
export type IAutoMovieGeometryError = IAutoMovieErrorBase<
  "geometry",
  "construction" | "measurement" | "mesh" | "surface"
>;

/** Geometry operations that either realize their product or report errors. */
export namespace IAutoMovieGeometryError {
  /** A realized product or explicit absence when its construction fails. */
  export type IResult<T> =
    | IAutoMovieResult.ISuccess<T, IAutoMovieGeometryError>
    | IAutoMovieResult.IFailure<null, IAutoMovieGeometryError>;
}
