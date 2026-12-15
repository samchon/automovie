import type {
  IAutoMovieHumanArmGuides,
  IAutoMovieHumanArmPiece,
} from "@automovie/interface";

import { HUMAN_ARM_GUIDES_ANGLES } from "../../internal/arm/arm-guides/HUMAN_ARM_GUIDES_ANGLES";
import { humanArmGuidesPrepareShape } from "../../internal/arm/arm-guides/humanArmGuidesPrepareShape";

/**
 * The arm's four guides and four sectors as functions of the walk: the spans'
 * rows laid end to end, each of the sixteen channels carried between them by
 * the natural cubic spline (the station rule, C2 along the walk).
 *
 * The guides stand at fixed section angles, forward, lateral, back and medial,
 * and each owns its radius and both angle derivatives along the whole arm; each
 * sector between two guides owns its fullness. A row a span copies from its
 * neighbour is the neighbour's, and is kept once. Past the first and last rows
 * the channels are held.
 */
export namespace AutoMovieHumanArmGuides {
  /** Section angles of the guides, radians: forward, lateral, back, medial. */
  export const ANGLES = HUMAN_ARM_GUIDES_ANGLES;

  /**
   * Prepare the station splines for the normalized sections of these spans.
   *
   * @param pieces The spans, proximal to distal.
   */
  export function prepareShape(
    pieces: readonly IAutoMovieHumanArmPiece[],
  ): IAutoMovieHumanArmGuides.ShapeResult {
    return humanArmGuidesPrepareShape(pieces);
  }
}
