import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "./IPanel";
import type { ILeaf as IAirborneQuadratureAggregateTypesLeaf } from "./ILeaf";
import type { IBranch as IAirborneQuadratureAggregateTypesBranch } from "./IBranch";

/**
 * A leaf and the branches from the tree's root down to it.
 */
export interface IPlace<Panel extends IAirborneQuadratureAggregateTypesPanel> {
  leaf: IAirborneQuadratureAggregateTypesLeaf<Panel>;
  branches: readonly IAirborneQuadratureAggregateTypesBranch<Panel>[];
}
