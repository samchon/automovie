import type { IAutoMoviePhysicalShape } from "./IAutoMoviePhysicalShape";

/** A capsule along local Y. */
export interface IAutoMoviePhysicalShapeCapsule
  extends IAutoMoviePhysicalShape.IBase {
  /** Capsule along local Y. */
  kind: "capsule";

  /** Positive metres. */
  radius: number;

  /** Nonnegative cylindrical half-length, metres. */
  halfLength: number;
}
