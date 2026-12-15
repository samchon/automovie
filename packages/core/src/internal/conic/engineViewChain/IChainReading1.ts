import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * First-order (`D1`) polar reading of a view chain at one `(station, phase)`:
 * chart point, `[R, dR/ds, dR/dphi]`, and whether the phase sits on a
 * curvature-discontinuous join.
 */
export interface IChainReading1 {
  /** Chart point where the phase's ray meets the chain, millimetres. */
  readonly point: AutoMovieVector2Tuple;

  /** Radius and its first partials `[R, dR/ds, dR/dphi]`. */
  readonly radial: readonly [number, number, number];

  /** True when the phase stands on a join whose curvatures differ. */
  readonly sided: boolean;
}
