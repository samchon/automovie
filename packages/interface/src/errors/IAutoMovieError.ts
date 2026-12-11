import type { IAutoMovieActingRhythmError } from "./IAutoMovieActingRhythmError";
import type { IAutoMovieArchetypeError } from "./IAutoMovieArchetypeError";
import type { IAutoMovieAuthoringDiagnostic } from "./IAutoMovieAuthoringDiagnostic";
import type { IAutoMovieCameraError } from "./IAutoMovieCameraError";
import type { IAutoMovieCollisionError } from "./IAutoMovieCollisionError";
import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";
import type { IAutoMovieGeometryError } from "./IAutoMovieGeometryError";
import type { IAutoMovieInspectionError } from "./IAutoMovieInspectionError";
import type { IAutoMovieMotionError } from "./IAutoMovieMotionError";
import type { IAutoMovieRecoveryError } from "./IAutoMovieRecoveryError";
import type { IAutoMovieRouteError } from "./IAutoMovieRouteError";
import type { IAutoMovieSemanticMaskError } from "./IAutoMovieSemanticMaskError";

/** SDK findings, discriminated by the producer's domain. */
export type IAutoMovieError =
  | IAutoMovieActingRhythmError
  | IAutoMovieArchetypeError
  | IAutoMovieAuthoringDiagnostic
  | IAutoMovieCameraError
  | IAutoMovieCollisionError
  | IAutoMovieConstraintError
  | IAutoMovieGeometryError
  | IAutoMovieInspectionError
  | IAutoMovieMotionError
  | IAutoMovieRecoveryError
  | IAutoMovieRouteError
  | IAutoMovieSemanticMaskError;

export namespace IAutoMovieError {
  /** SDK findings keyed by their domain. */
  export type Mapper = { [ErrorT in IAutoMovieError as ErrorT["domain"]]: ErrorT };
}
