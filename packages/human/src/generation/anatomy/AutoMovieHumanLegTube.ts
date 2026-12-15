import type { IAutoMovieHumanLegTube } from "@automovie/interface";

import { HUMAN_LEG_TUBE_COUNT } from "../../internal/leg/leg-tube/HUMAN_LEG_TUBE_COUNT";
import { HUMAN_LEG_TUBE_SPANS } from "../../internal/leg/leg-tube/HUMAN_LEG_TUBE_SPANS";
import { humanLegTubeOf } from "../../internal/leg/leg-tube/humanLegTubeOf";

/**
 * The leg's tube: the section at a station, in the section's own chart about
 * the axis point (`x` forward, `z` lateral), assembled from the eight guides,
 * the eight sector arcs between them and the reliefs, scaled so its taut girth
 * is the girth law's.
 *
 * Each sector is a chord arc between its two guides' jets
 * (`AutoMovieHumanChordArc`) sampled at its 33 knots; each guide writes its
 * three control points exactly (`AutoMovieHumanSeamKnot.assemble`), so the
 * section is G2 across every guide. The shape is in units of the girth over 2
 * pi, so the scale `K` that makes the section's hull (a taut tape) measure the
 * girth is solved on the very section emitted, reliefs included: a girth input
 * is honoured at its site on this surface with no ratio. The guides and sectors
 * are the base envelope; each relief joins it along the knot's outward ray by
 * the shared operators: a bump adds volume only (AutoMovieHumanSeamUnion.bump),
 * a declared recess removes it (AutoMovieHumanSeamCarve.dent).
 */
export namespace AutoMovieHumanLegTube {
  /** Control points of the section: eight sectors of 33 knot spans. */
  export const COUNT = HUMAN_LEG_TUBE_COUNT;

  /** Knot spans of one sector. */
  export const SPANS = HUMAN_LEG_TUBE_SPANS;

  /**
   * The tube.
   *
   * @param input The joints, the girth law and the reliefs.
   * @returns The section at a station.
   */
  export function of(
    input: IAutoMovieHumanLegTube.IInput,
  ): IAutoMovieHumanLegTube.OfResult {
    return humanLegTubeOf(input);
  }
}
