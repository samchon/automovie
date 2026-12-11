import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieActingRhythmError } from "./IAutoMovieActingRhythmError";
import type { IAutoMovieArchetypeError } from "./IAutoMovieArchetypeError";
import type { IAutoMovieCameraError } from "./IAutoMovieCameraError";
import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";
import type { IAutoMovieErrorAlternatives } from "./IAutoMovieErrorAlternatives";
import type { IAutoMovieErrorRange } from "./IAutoMovieErrorRange";
import type { IAutoMovieGeometryError } from "./IAutoMovieGeometryError";
import type { IAutoMovieInspectionError } from "./IAutoMovieInspectionError";
import type { IAutoMovieMotionError } from "./IAutoMovieMotionError";
import type { IAutoMovieRecoveryError } from "./IAutoMovieRecoveryError";
import type { IAutoMovieRouteError } from "./IAutoMovieRouteError";
import type { IAutoMovieSweptCapsuleCollision } from "./IAutoMovieSweptCapsuleCollision";

/** SDK findings, discriminated by the producer's domain. */
export type IAutoMovieError =
  | IAutoMovieActingRhythmError
  | IAutoMovieArchetypeError
  | IAutoMovieCameraError
  | IAutoMovieConstraintError
  | IAutoMovieGeometryError
  | IAutoMovieInspectionError
  | IAutoMovieMotionError
  | IAutoMovieRecoveryError
  | IAutoMovieRouteError
  | IAutoMovieSweptCapsuleCollision.IError;

/** Feasible inputs and the in-film address of a finding. */
export namespace IAutoMovieError {
  /** Bounded numbers or a list of authored choices. */
  export type IFeasible = IAutoMovieErrorRange | IAutoMovieErrorAlternatives;

  /** Address available to a time-based inspection or overlay. */
  export interface ILocation {
    /** Name of the affected subject. */
    readonly subject?: string;

    /** Name of the affected action. */
    readonly act?: string;

    /** One-based occurrence of the action. */
    readonly instance?: number;

    /** Second on the film clock. */
    readonly filmTime?: number;

    /** Witness position in metres in the scene's world frame. */
    readonly point?: IAutoMovieVector3;
  }
}
