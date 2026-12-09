import type { IHumanDigitNailRow } from "./IHumanDigitNailRow";
import type { IHumanNailSkinSamplingParams } from "./IHumanNailSkinSamplingParams";
import type { IHumanNailSolverParams } from "./IHumanNailSolverParams";

/**
 * Complete injectable parameter bundle for constructing all ten one-side digit
 * nails (fingers and toes) from lofted digit families and segment frames.
 *
 * Provisional limitation: while fingernail width/aspect/radius/thickness and
 * hallux thickness trace to published biometric cohorts (`Source`), the axial
 * roll prior spread (`rollPriorSpreadRad`), skin-fit uncertainty
 * (`solver.skinFitRmsMm`), fold depth, lunula ratio, and lesser-toe thickness
 * remain single-specimen `Own` / `ESTIMATE` priors.
 */
export interface IHumanDigitNailsParams {
  /** Per-digit biometric nail rows for one side of the body. */
  readonly rows: readonly IHumanDigitNailRow[];
  /** Nominal fold-blend chord width, mm (`> 0`); plate side margin equals `3 * chordMm`. */
  readonly chordMm: number;
  /** Prior standard deviation of axial nail roll from the distal segment frame, rad (`> 0`). */
  readonly rollPriorSpreadRad: number;
  /** Bilinear skin sampling net parameters over the distal phalanx. */
  readonly skinSampling: IHumanNailSkinSamplingParams;
  /** Geometric and numerical solver parameters for `buildHumanNail`. */
  readonly solver: IHumanNailSolverParams;
}
