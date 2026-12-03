import type { IAutoMovieRecoverySourcePortReferenceBoundary } from "./IAutoMovieRecoverySourcePortReferenceBoundary";
import type { IAutoMovieRecoverySourcePortReferenceContact } from "./IAutoMovieRecoverySourcePortReferenceContact";
import type { IAutoMovieRecoverySourcePortReferenceCurve } from "./IAutoMovieRecoverySourcePortReferenceCurve";

/**
 * Typed source-free address of a saved observation or named boundary associated
 * with a port.
 */
export type IAutoMovieRecoverySourcePortReference =
  | IAutoMovieRecoverySourcePortReferenceCurve
  | IAutoMovieRecoverySourcePortReferenceContact
  | IAutoMovieRecoverySourcePortReferenceBoundary;
