/**
 * Injectable parameters controlling sill-profile attenuation and receiving-rail
 * facial retreat when nasal depth outpaces alar breadth (leptorrhine excess).
 *
 * Provisional maturity (`ESTIMATE`): piecewise-smooth surrogate calibrated on
 * single-specimen nasal caliper extremes (depth +20% / breadth -10%); future
 * revisions should place the receiving rail directly from realized nasal-port
 * clearance geometry.
 */
export interface IHumanNosePortRetreatParams {
  /** Depth-over-breadth ratio excess at which sill relief fades to zero and rail retreat begins (> 0). */
  readonly sillFadeExcess: number;
  /** Depth-over-breadth ratio excess at which rail retreat reaches `maxRetreatMm` (> `sillFadeExcess`). */
  readonly fullRetreatExcess: number;
  /** Maximum receiving-rail retreat toward the face, mm (>= 0). */
  readonly maxRetreatMm: number;
}
