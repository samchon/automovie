import type { IBase as IAirborneQuadratureAggregateTypesBase } from "./IBase";
import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "./IPanel";

/**
 * An actual live panel and its fixed derived error coordinates.
 */
export interface ILeaf<
  Panel extends IAirborneQuadratureAggregateTypesPanel,
> extends IAirborneQuadratureAggregateTypesBase {
  readonly kind: "leaf";
  readonly panel: Panel;
}
