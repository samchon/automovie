import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Closed-form partial derivatives of the stereographic swivel angle with
 * respect to world elbow and wrist positions (radians per metre).
 */
export interface IStereographicSwivelJacobian {
  /** Partial derivative `d(psi) / d(elbow)`, radians per metre. */
  readonly dPsiDElbow: IAutoMovieVector3;

  /** Partial derivative `d(psi) / d(wrist)`, radians per metre. */
  readonly dPsiDWrist: IAutoMovieVector3;
}
