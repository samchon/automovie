import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "./IPanel";
import type { IPlace as IAirborneQuadratureAggregateTypesPlace } from "./IPlace";

/**
 * A tree under one set of weights.
 */
export interface IWeighed<
  Panel extends IAirborneQuadratureAggregateTypesPanel,
> {
  /**
   * Enclose the sum of weighted panel measures and the caller-measured
   * additional aggregation roundoff, all in the same output unit.
   */
  estimate(roundoff: number): number;
  /**
   * Select the true maximum, with earlier-time ties.
   */
  worst(): IAirborneQuadratureAggregateTypesPlace<Panel>;
}
