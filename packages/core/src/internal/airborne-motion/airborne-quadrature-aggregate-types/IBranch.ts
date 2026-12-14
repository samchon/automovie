import type { IBase as IAirborneQuadratureAggregateTypesBase } from "./IBase";
import type { INode as IAirborneQuadratureAggregateTypesNode } from "./INode";
import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "./IPanel";

/**
 * A binary partition whose aggregates enclose both current children.
 */
export interface IBranch<
  Panel extends IAirborneQuadratureAggregateTypesPanel,
> extends IAirborneQuadratureAggregateTypesBase {
  readonly kind: "branch";
  readonly left: IAirborneQuadratureAggregateTypesNode<Panel>;
  readonly right: IAirborneQuadratureAggregateTypesNode<Panel>;
}
