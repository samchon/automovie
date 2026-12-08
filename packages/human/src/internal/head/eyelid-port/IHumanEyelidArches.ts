import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * Paired upper and lower palpebral arch control points in frontal
 * `[lateralMm, verticalMm]` coordinates relative to the eye frame origin,
 * ordered by strictly increasing lateral coordinate from medial to lateral
 * canthus, with a local fillet span at both canthal tips.
 *
 * Provisional representation: encoding the palpebral fissure as frontal 2D
 * control curves is an immature specimen-parameterized approximation pending
 * an anatomical lid model derived from tarsal plates, canthal tendons, and
 * spherical-globe tangent wrapping.
 */
export interface IHumanEyelidArches {
  readonly upper: readonly AutoMovieVector2Tuple[];
  readonly lower: readonly AutoMovieVector2Tuple[];
  readonly tipFilletMm: number;
}
