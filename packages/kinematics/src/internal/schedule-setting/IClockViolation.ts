import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IAskedDuration } from "./IAskedDuration";

/** A measured miss with a separate duration derived for its declared moments. */
export interface IClockViolation extends AutoMovieKinematicsBaseChecking.IViolation {
  /** Absolute endpoint rates do not scale with the clock. */
  readonly duration?: IAskedDuration;
}
