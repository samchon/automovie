import type { IAutoMovieHumanNail } from "@automovie/interface";

/**
 * Injectable per-digit biometric nail proportions and anatomical segment mapping.
 *
 * Basis notes for typical specimen presets:
 * - Fingernail width/DIP-breadth, crown radius/width, and width/length aspect
 *   ratios derive from biometric cohorts (`Source`: Jung et al. 2015, Arch Plast
 *   Surg 42(6):753-760; Bellinato et al. 2023, Arch Dermatol Res 315(3):593-600;
 *   Ha et al. 2024, J Dermatol 51(8):1117-1119).
 * - Hallux plate thickness derives from longitudinal ultrasound (`Source`:
 *   López Ripado et al. 2024, Clin Anat 37(3):366-374).
 * - Lesser-toe thickness, healthy proximal fold depth, and lunula arc ratios
 *   remain provisional `ESTIMATE` entries pending dedicated biometric surveys.
 */
export interface IHumanDigitNailRow {
  /** Digit family name (e.g., `"finger.index"`, `"toe.big"`). */
  readonly digit: string;
  /** Distal phalanx segment frame key (e.g., `"index.distal"`, `"bigtoe.distal"`). */
  readonly segment: string;
  /**
   * True for hand digits (whose ISB segment frame has `-Y` distal and `-X`
   * dorsal); false for foot toes (whose frame has `+X` distal and `+Y` dorsal).
   */
  readonly hand: boolean;
  /** Dimensionless and millimetre nail plate proportions for this ray. */
  readonly proportions: IAutoMovieHumanNail.IProportions;
}
