import type { IAutoMovieSolidSurface } from "../construction/IAutoMovieSolidSurface";
import type { IAutoMovieHumanF1NativeRoot } from "./IAutoMovieHumanF1NativeRoot";

/** A root inspection column with source jets and residuals available. */
export interface IAutoMovieHumanF1NativeRootInspected
  extends IAutoMovieHumanF1NativeRoot.IRootRow {
  /** The full source2 capabilities used by this row are available. */
  success: true;
  /** New target-curve clock2, distinct from physical source derivatives. */
  targetClock2: IAutoMovieHumanF1NativeRoot.IInspectedTargetClock2;
  /** Emitted rail station minus the raw desired native station, mm. */
  railReclockStationResidualMm: number;
  /**
   * Residual normal/tangent parts at their own actual parent/candidate/final
   * source.
   */
  normalAndTangent: IAutoMovieHumanF1NativeRoot.IInspectedNormalAndTangent;
  /** Actual complete parent physical2 in station-mm/phase-radian coordinates. */
  physicalParent2: IAutoMovieSolidSurface.IJet;
  /**
   * Actual complete provisional candidate physical2 in the same coordinate
   * units.
   */
  physicalCandidate2: IAutoMovieSolidSurface.IJet;
  /**
   * Actual complete final source physical2; unavailable orders are not
   * filled.
   */
  physicalFinal2: IAutoMovieSolidSurface.IJet;
  /** Final minus candidate, by physical derivative order and its own units. */
  protectedSourceSigned: IAutoMovieSolidSurface.IJet;
  /** Target residuals of the provisional candidate, world mm. */
  candidateResidual: IAutoMovieHumanF1NativeRoot.IInspectedCandidateResidual;
  /** Target residuals of the actual final source, world mm. */
  finalResidual: IAutoMovieHumanF1NativeRoot.IInspectedFinalResidual;
  /**
   * Actual physical versus new-target/normalized-operator derivative
   * conventions.
   */
  units: string;
}
