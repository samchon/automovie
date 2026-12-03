/*
 * Type contracts shared by the private adaptive quadrature implementation.
 */
export namespace AirborneQuadratureAggregateTypes {
  /*
   * Actual numeric panel data used by the aggregation algorithm.
   *
   * Start seconds order ties; value and absolute error use the integrand's
   * output coordinates. Reuses the actual quadrature panel's numeric estimates
   * without physical or action vocabulary. The aggregate needs only time
   * ordering, values and error components, while the panel producer retains its
   * own sample data. No guessed curve, body identity or success marker enters
   * the panel contract.
   */
  export interface IPanel {
    /*
     * First second, ordering exact-score ties.
     */
    start: number;
    /*
     * Finite corrected integral coordinates.
     */
    value: readonly number[];
    /*
     * Absolute componentwise truncation estimates.
     */
    error: readonly number[];
  }

  /*
   * A fresh integral snapshot and borrowed roundoff for one current tree state.
   *
   * Values and additional aggregation roundoff retain the original output
   * units; value is a fresh snapshot and roundoff is borrowed from the tree
   * that was read. Separates numerical accumulation error from the panel
   * truncation estimator instead of hiding it in a physical tolerance. The
   * quadrature caller uses both arrays only while judging the current integral.
   * Neither borrowed array can certify a continuous integrand or final flight
   * error.
   */
  export interface IRead {
    /*
     * Fresh snapshot of the current pairwise integral sum, read-only for
     * callbacks.
     */
    value: readonly number[];
    /*
     * Outward bound on new aggregate-addition roundoff, in the same units.
     */
    roundoff: readonly number[];
  }

  /*
   * Value reads, weighted priorities and local panel replacement of a tree.
   *
   * Each operation takes the tree it reads and changes none. A replacement
   * returns the tree that has the actual children in place of their former
   * leaf. The adaptive quadrature consumes the members to read, judge, select
   * and refine the current partition. A priority query always receives the
   * current weights; there is no stale-score cache or test-only counter.
   */
  export interface IAggregate<Panel extends IPanel> {
    /*
     * The tree of the first panel alone.
     */
    root: INode<Panel>;
    /*
     * Copy a tree's integral and borrow its roundoff.
     */
    read(root: INode<Panel>): IRead;
    /*
     * Weigh a tree's panel measures, their weights checked once.
     */
    prepareWeighed(
      root: INode<Panel>,
      weights: readonly number[],
    ): IWeighed<Panel>;
    /*
     * The tree that has a panel's actual two children in its place.
     */
    replace(
      root: INode<Panel>,
      place: IPlace<Panel>,
      left: Panel,
      right: Panel,
    ): INode<Panel>;
  }

  /*
   * A tree under one set of weights.
   */
  export interface IWeighed<Panel extends IPanel> {
    /*
     * Enclose the sum of weighted panel measures and the caller-measured
     * additional aggregation roundoff, all in the same output unit.
     */
    estimate(roundoff: number): number;
    /*
     * Select the true maximum, with earlier-time ties.
     */
    worst(): IPlace<Panel>;
  }

  /*
   * A leaf and the branches from the tree's root down to it.
   */
  export interface IPlace<Panel extends IPanel> {
    leaf: ILeaf<Panel>;
    branches: readonly IBranch<Panel>[];
  }

  /*
   * Numeric subtree totals.
   */
  export interface IBase {
    readonly value: readonly number[];
    readonly roundoff: readonly number[];
    readonly sum: readonly number[];
    readonly maximum: readonly number[];
    readonly start: number;
  }

  /*
   * An actual live panel and its fixed derived error coordinates.
   */
  export interface ILeaf<Panel extends IPanel> extends IBase {
    readonly kind: "leaf";
    readonly panel: Panel;
  }

  /*
   * A binary partition whose aggregates enclose both current children.
   */
  export interface IBranch<Panel extends IPanel> extends IBase {
    readonly kind: "branch";
    readonly left: INode<Panel>;
    readonly right: INode<Panel>;
  }

  /*
   * The discriminant makes a panel and child pair mutually exclusive.
   */
  export type INode<Panel extends IPanel> = ILeaf<Panel> | IBranch<Panel>;
}
