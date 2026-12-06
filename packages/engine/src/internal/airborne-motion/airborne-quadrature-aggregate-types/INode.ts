import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "./IPanel";
import type { ILeaf as IAirborneQuadratureAggregateTypesLeaf } from "./ILeaf";
import type { IBranch as IAirborneQuadratureAggregateTypesBranch } from "./IBranch";

/**
 * The discriminant makes a panel and child pair mutually exclusive.
 */
export type INode<Panel extends IAirborneQuadratureAggregateTypesPanel> = IAirborneQuadratureAggregateTypesLeaf<Panel> | IAirborneQuadratureAggregateTypesBranch<Panel>;
