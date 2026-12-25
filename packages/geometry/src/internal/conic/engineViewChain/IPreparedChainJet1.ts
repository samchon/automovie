import type * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
/**
 * Precomputed station-only first-order (`D1`) arc coefficients for a prepared
 * view chain section.
 *
 * After the primal rows, each arc stores the derivatives of its start,
 * middle control and weight. Its end is the following arc's start.
 */
export interface IPreparedChainJet1 {
  readonly compiled: ICompiledChainSection;
  readonly derivativeOffset: number;
}

type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;
