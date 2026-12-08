import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanEyelidArches } from "./IHumanEyelidArches";

/**
 * Injectable geometric parameters for attaching a palpebral-fissure eyelid port
 * between a head wall loft and a recessed orbital pocket.
 *
 * Provisional representation: scaling specimen-calibrated frontal outlines
 * (`hostArches`, `pocketArches`) isotropically by `referenceCanthalSpanMm`
 * about a fixed star-shaped pole (`rimCentreMm`) is an immature approximation;
 * future revisions should derive lid margins and conjunctival-fornix rails from
 * orbital landmarks, fissure height/tilt parameters, and globe-tangent wrap.
 */
export interface IHumanEyelidPortParams {
  /** Reference medial-to-lateral canthal span used to scale frontal outlines isotropically, mm. */
  readonly referenceCanthalSpanMm: number;
  /** Star-shaped radial guide centre `[verticalMm, lateralMm]` in the frontal eye plane, mm. */
  readonly rimCentreMm: AutoMovieVector2Tuple;
  /** Skin-side palpebral opening arches on the host head wall. */
  readonly hostArches: IHumanEyelidArches;
  /** Inner conjunctival-fornix arches on the recessed orbital pocket. */
  readonly pocketArches: IHumanEyelidArches;
  /** Columns sampled around the eyelid port band. */
  readonly columns: number;
  /** Rows across the eyelid port band from host rim to pocket rail. */
  readonly rows: number;
  /** Depth step along the pocket axis when bracketing each column's rail, mm. */
  readonly railScanMm: number;
}
