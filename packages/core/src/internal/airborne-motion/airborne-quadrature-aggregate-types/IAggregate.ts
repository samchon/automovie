import type { INode as IAirborneQuadratureAggregateTypesNode } from "./INode";
import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "./IPanel";
import type { IPlace as IAirborneQuadratureAggregateTypesPlace } from "./IPlace";
import type { IRead as IAirborneQuadratureAggregateTypesRead } from "./IRead";
import type { IWeighed as IAirborneQuadratureAggregateTypesWeighed } from "./IWeighed";

/**
 * Value reads, weighted priorities and local panel replacement of a tree.
 *
 * Each operation takes the tree it reads and changes none. A replacement
 * returns the tree that has the actual children in place of their former
 * leaf. The adaptive quadrature consumes the members to read, judge, select
 * and refine the current partition. A priority query always receives the
 * current weights; there is no stale-score cache or test-only counter.
 */
export interface IAggregate<
  Panel extends IAirborneQuadratureAggregateTypesPanel,
> {
  /**
   * The tree of the first panel alone.
   */
  root: IAirborneQuadratureAggregateTypesNode<Panel>;
  /**
   * Copy a tree's integral and borrow its roundoff.
   */
  read(
    root: IAirborneQuadratureAggregateTypesNode<Panel>,
  ): IAirborneQuadratureAggregateTypesRead;
  /**
   * Weigh a tree's panel measures, their weights checked once.
   */
  prepareWeighed(
    root: IAirborneQuadratureAggregateTypesNode<Panel>,
    weights: readonly number[],
  ): IAirborneQuadratureAggregateTypesWeighed<Panel>;
  /**
   * The tree that has a panel's actual two children in its place.
   */
  replace(
    root: IAirborneQuadratureAggregateTypesNode<Panel>,
    place: IAirborneQuadratureAggregateTypesPlace<Panel>,
    left: Panel,
    right: Panel,
  ): IAirborneQuadratureAggregateTypesNode<Panel>;
}
