import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanEyelidArches } from "./IHumanEyelidArches";
import type { IHumanEyelidMarginShelfParams } from "./IHumanEyelidMarginShelfParams";

/**
 * Injectable geometric parameters for attaching a palpebral-fissure eyelid port
 * between a head wall loft and a recessed orbital pocket.
 *
 * Provisional representation: scaling specimen-calibrated frontal outlines
 * (`hostArches`) isotropically by `referenceCanthalSpanMm` about a star-shaped
 * pole (`rimCentreMm`) is an immature approximation; when `marginShelf` is
 * supplied, the posterior conjunctival rail and cross-band tarsal margin shelf
 * are derived from anatomical lid-margin thickness and differential-geometric
 * outward offsets rather than a second empirical control table.
 */
export interface IHumanEyelidPortParams {
  /**
   * Reference canthal span for the frontal outlines and rim centre, mm.
   * The shelf and recess measurements are already in the target face's mm.
   *
   * @exclusiveMinimum 0
   */
  readonly referenceCanthalSpanMm: number;
  /** Star-shaped radial guide centre `[verticalMm, lateralMm]` in the frontal eye plane, mm. */
  readonly rimCentreMm: AutoMovieVector2Tuple;
  /** Skin-side palpebral opening arches on the host head wall (anterior ciliary border). */
  readonly hostArches: IHumanEyelidArches;
  /** Optional explicit conjunctival-fornix arches on the recessed orbital pocket; derived from `hostArches` + `marginShelf` when omitted. */
  readonly pocketArches?: IHumanEyelidArches;
  /** Optional anatomical tarsal margin shelf law controlling posterior rail recess, AP shelf depth, and cross-band bevel squareness. */
  readonly marginShelf?: IHumanEyelidMarginShelfParams;
  /**
   * Columns sampled around the eyelid port band.
   *
   * @minimum 3
   */
  readonly columns: number;
  /**
   * Rows across the eyelid port band from host rim to pocket rail.
   *
   * @minimum 1
   */
  readonly rows: number;
  /**
   * Depth step along the pocket axis when bracketing each column's rail, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly railScanMm: number;
}
