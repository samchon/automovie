import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * What a bowling lane measures where its author says nothing, metres.
 *
 * `spacing`, `headpin`, `pit`, `approach` and `gutter` are the ten-pin lane's
 * of the USBC Equipment Specifications: pins 12 in apart, the first 60 ft from
 * the foul line, 62 ft 10 3/16 in to the pit, a 15 ft approach and gutters 9
 * 1/4 in wide. The rest is estimated.
 */
export const BOWLING_LANE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeBowlingLane.Shape, number>
> = {
  spacing: 12 * INCH,
  headpin: 720 * INCH,
  pit: 34.1875 * INCH,
  approach: 180 * INCH,
  foulLine: INCH,
  gutter: 9.25 * INCH,
  gutterDrop: 0.11,
  slab: 0.12,
  spot: 1.125 * INCH,
  inlay: 0.0005,
};
