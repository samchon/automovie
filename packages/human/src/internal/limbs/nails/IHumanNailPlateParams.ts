/**
 * Injectable dimensionless proportion ratios for a parabolic dorsal nail plate
 * (`humanNailPlateSizeWithParams`).
 *
 * Provisional limitation: length, width, transverse sag, and longitudinal
 * free-edge lift shares are `ESTIMATE` geometric conventions pending
 * population-calibrated distal phalanx biometry.
 */
export interface IHumanNailPlateParams {
  /** Plate length divided by distal phalanx length (`> 0`). */
  readonly lengthShare: number;
  /** Plate width divided by distal section breadth (`> 0`). */
  readonly widthShare: number;
  /** Transverse crown rise (sagitta) divided by plate width (`>= 0`). */
  readonly sagShare: number;
  /** Longitudinal free-edge lift divided by plate length (`>= 0`). */
  readonly liftShare: number;
}
