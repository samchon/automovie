import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieVector3 } from "../../geometry";
import type { IAutoMoviePerformanceReader } from "../../motion";
import type { IAutoMovieShotJoint } from "./IAutoMovieShotJoint";
import type { IAutoMovieShotPath } from "./IAutoMovieShotPath";

/** Resolve a world point independently of where the camera stands. */
export type IAutoMovieShotTarget =
  | IAutoMovieShotJoint
  | IAutoMovieShotTarget.IFrame
  | IAutoMovieShotTarget.IPoint
  | Pick<IAutoMovieShotPath, "type" | "location" | "path" | "keys">;

export namespace IAutoMovieShotTarget {
  export interface IFrame extends Omit<IAutoMoviePerformanceReader.IFrameRequest, "type"> {
    readonly type: "site" | "part" | "display-site";
    readonly location: IAutoMovieCompilerLocation;
    /** Metres in the named local frame. Omit for the origin. */
    readonly offset?: IAutoMovieVector3;
  }

  export interface IPoint {
    readonly type: "point";
    readonly location: IAutoMovieCompilerLocation;
    readonly point: IAutoMovieVector3;
  }
}
