import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Paired upper and lower palpebral arch control points in frontal
 * `[lateralMm, verticalMm]` coordinates relative to the eye frame origin,
 * ordered by strictly increasing lateral coordinate from medial to lateral
 * canthus, with sampling-invariant conic corner rounding at both canthi.
 *
 * Provisional representation: encoding the palpebral fissure as frontal 2D
 * control curves is an immature specimen-parameterized approximation pending
 * an anatomical lid model derived directly from tarsal plates, canthal tendons,
 * and spherical-globe tangent wrapping.
 */
export interface IHumanEyelidArches {
  readonly upper: readonly AutoMovieVector2Tuple[];
  readonly lower: readonly AutoMovieVector2Tuple[];
  /** Shared fallback canthal fillet setback along lateral coordinate `z`, mm (`>= 0`). */
  readonly tipFilletMm: number;
  /** Optional medial canthus fillet setback (lacrimal lake / caruncle rounding), mm (`>= 0`). */
  readonly medialTipFilletMm?: number;
  /** Optional lateral canthus fillet setback (sharp acute lateral commissure), mm (`>= 0`). */
  readonly lateralTipFilletMm?: number;
}
