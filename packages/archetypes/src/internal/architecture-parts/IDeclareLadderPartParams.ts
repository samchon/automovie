import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";

/** Parameters for declaring a fixed or leaning ladder as a reusable part. */
export interface IDeclareLadderPartParams
  extends Partial<Record<AutoMovieArchetypeLadder.Dimension, PartMeasure>> {
  /** Upright `"fixed"` or tilted `"leaning"` ladder. Default `"fixed"`. */
  readonly kind?: AutoMovieArchetypeLadder.Kind;

  /** Number of rungs (>= 1). Default `8`. */
  readonly rungs?: number;

  /** Horizontal wall offset as a share of working length in `[0, 1)`. */
  readonly lean?: PartMeasure;

  /** Ladder color as `#rrggbb`. */
  readonly color?: string;
}
