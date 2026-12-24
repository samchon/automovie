import type { IAutoMovieArchetypeError } from "./IAutoMovieArchetypeError";
import type { IAutoMovieAuthoringDiagnostic } from "./IAutoMovieAuthoringDiagnostic";
import type { IAutoMovieCameraError } from "./IAutoMovieCameraError";
import type { IAutoMovieCollisionError } from "./IAutoMovieCollisionError";
import type { IAutoMovieCompilerFinding } from "./IAutoMovieCompilerFinding";
import type { IAutoMovieConstraintError } from "./IAutoMovieConstraintError";
import type { IAutoMovieExportError } from "./IAutoMovieExportError";
import type { IAutoMovieGeometryError } from "./IAutoMovieGeometryError";
import type { IAutoMovieHumanError } from "./IAutoMovieHumanError";
import type { IAutoMovieInspectionError } from "./IAutoMovieInspectionError";
import type { IAutoMovieMotionError } from "./IAutoMovieMotionError";
import type { IAutoMoviePhysicalCoupledTargetError } from "./IAutoMoviePhysicalCoupledTargetError";
import type { IAutoMoviePhysicalSimulationError } from "./IAutoMoviePhysicalSimulationError";
import type { IAutoMovieRecoveryError } from "./IAutoMovieRecoveryError";
import type { IAutoMovieRouteError } from "./IAutoMovieRouteError";
import type { IAutoMovieSemanticMaskError } from "./IAutoMovieSemanticMaskError";
import type { IAutoMovieVideoEncodingError } from "./IAutoMovieVideoEncodingError";

/**
 * SDK findings, discriminated by the producer's domain.
 *
 * @todo Waits for the engine to report a failed constraint with its frames,
 *   interval, value and bound. Then that finding replaces the human law here.
 */
export type IAutoMovieError =
  | IAutoMovieArchetypeError
  | IAutoMovieAuthoringDiagnostic
  | IAutoMovieCameraError
  | IAutoMovieCollisionError
  | IAutoMovieCompilerFinding
  | IAutoMovieConstraintError
  | IAutoMovieExportError
  | IAutoMovieGeometryError
  | IAutoMovieHumanError
  | IAutoMovieInspectionError
  | IAutoMovieMotionError
  | IAutoMoviePhysicalCoupledTargetError
  | IAutoMoviePhysicalSimulationError
  | IAutoMovieRecoveryError
  | IAutoMovieRouteError
  | IAutoMovieSemanticMaskError
  | IAutoMovieVideoEncodingError;

export namespace IAutoMovieError {
  /** Domains of SDK findings. */
  export type Domain = IAutoMovieError["domain"];

  /** SDK findings keyed by their domain. */
  export type Mapper = { [ErrorT in IAutoMovieError as ErrorT["domain"]]: ErrorT };
}
