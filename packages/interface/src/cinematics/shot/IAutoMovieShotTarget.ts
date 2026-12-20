import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieVector3 } from "../../geometry";
import type { IAutoMoviePerformanceJoint, IAutoMoviePerformanceReader } from "../../motion";
import type { IAutoMovieShotJoint } from "./IAutoMovieShotJoint";
import type { IAutoMovieShotPath } from "./IAutoMovieShotPath";
import type { IAutoMovieShotPoint } from "./IAutoMovieShotPoint";

/** Resolve a world point independently of where the camera stands. */
export type IAutoMovieShotTarget =
  | IAutoMovieShotJoint
  | IAutoMovieShotTarget.IFrame
  | IAutoMovieShotPoint
  | Pick<IAutoMovieShotPath, "type" | "location" | "path" | "keys">;

export namespace IAutoMovieShotTarget {
  export type IFrame = Exclude<
    IAutoMoviePerformanceReader.IFrameRequest,
    IAutoMoviePerformanceJoint
  > & IAutoMovieShotTarget.IOffset;

  export interface IOffset {
    readonly location: IAutoMovieCompilerLocation;
    /** Metres in the named local frame. Omit for the origin. */
    readonly offset?: IAutoMovieVector3;
  }
}
