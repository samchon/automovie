import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import type { IAggregate as IAirborneQuadratureAggregateTypesAggregate } from "./airborne-quadrature-aggregate-types/IAggregate";
import type { IBranch as IAirborneQuadratureAggregateTypesBranch } from "./airborne-quadrature-aggregate-types/IBranch";
import type { ILeaf as IAirborneQuadratureAggregateTypesLeaf } from "./airborne-quadrature-aggregate-types/ILeaf";
import type { INode as IAirborneQuadratureAggregateTypesNode } from "./airborne-quadrature-aggregate-types/INode";
import type { IPanel as IAirborneQuadratureAggregateTypesPanel } from "./airborne-quadrature-aggregate-types/IPanel";
import type { IPlace as IAirborneQuadratureAggregateTypesPlace } from "./airborne-quadrature-aggregate-types/IPlace";
import type { IRead as IAirborneQuadratureAggregateTypesRead } from "./airborne-quadrature-aggregate-types/IRead";
import type { IWeighed as IAirborneQuadratureAggregateTypesWeighed } from "./airborne-quadrature-aggregate-types/IWeighed";
import { upperAirborneQuadratureSum } from "./upperAirborneQuadratureSum";
import { weightAirborneQuadrature } from "./weightAirborneQuadrature";

/**
 * Maintain adaptive quadrature sums and a changing nonnegative error measure.
 * Each panel has fixed error components e; its current priority is w(value).e.
 * Internal nodes keep component sums and maxima. The maxima bound every
 * descendant priority for the current weights, so branch-and-bound selects the
 * real maximum without keeping stale scores when the integral changes.
 * Parameter first: The first actual Simpson panel.
 * Parameter components: Fixed nonnegative error components, independent of the
 * whole integral.
 * Returns: The first panel's tree and the operations that read a tree or return
 * the next one.
 */
export function prepareAirborneQuadratureAggregate<
  Panel extends IAirborneQuadratureAggregateTypesPanel,
>(
  first: Panel,
  components: (error: readonly number[]) => readonly number[],
): IAirborneQuadratureAggregateTypesAggregate<Panel> {
  type ILeaf = IAirborneQuadratureAggregateTypesLeaf<Panel>;
  type IBranch = IAirborneQuadratureAggregateTypesBranch<Panel>;
  type INode = IAirborneQuadratureAggregateTypesNode<Panel>;
  type IPlace = IAirborneQuadratureAggregateTypesPlace<Panel>;
  const initial: readonly number[] = [...components(first.error)];
  const width: number = initial.length;
  function leaf(panel: Panel, error: readonly number[]): ILeaf {
    if (
      width === 0 ||
      error.length !== width ||
      !error.every((v: number): boolean => v >= 0)
    )
      throw new Error(
        "A quadrature aggregate needs fixed nonnegative error components",
      );
    return {
      kind: "leaf",
      panel,
      value: [...panel.value],
      roundoff: panel.value.map((): number => 0),
      sum: error,
      maximum: [...error],
      start: panel.start,
    };
  }
  function join(left: INode, right: INode, length: number): IBranch {
    const value: number[] = [];
    const roundoff: number[] = [];
    for (let i: number = 0; i < length; i++) {
      const a: number = left.value[i]!;
      const b: number = right.value[i]!;
      const sum: number = a + b;
      const back: number = sum - a;
      const lost: number = a - (sum - back) + (b - back);
      value[i] = sum;
      roundoff[i] = upperAirborneQuadratureSum(
        upperAirborneQuadratureSum(left.roundoff[i]!, right.roundoff[i]!),
        Math.abs(lost),
      );
    }
    const sum: number[] = [];
    const maximum: number[] = [];
    for (let i: number = 0; i < width; i++) {
      sum[i] = upperAirborneQuadratureSum(left.sum[i]!, right.sum[i]!);
      maximum[i] = Math.max(left.maximum[i]!, right.maximum[i]!);
    }
    return {
      kind: "branch",
      left,
      right,
      value,
      roundoff,
      sum,
      maximum,
      start: Math.min(left.start, right.start),
    };
  }
  function weightsValid(weights: readonly number[]): void {
    if (
      weights.length !== width ||
      !weights.every((v: number): boolean => v >= 0)
    )
      throw new Error(
        "A quadrature aggregate needs matching nonnegative weights",
      );
  }
  return {
    root: leaf(first, initial),
    read: (root: INode): IAirborneQuadratureAggregateTypesRead => ({
      value: [...root.value],
      roundoff: root.roundoff,
    }),
    prepareWeighed: (
      root: INode,
      weights: readonly number[],
    ): IAirborneQuadratureAggregateTypesWeighed<Panel> => {
      weightsValid(weights);
      return {
        estimate: (roundoff: number): number => {
          if (roundoff < 0)
            throw new Error("A quadrature roundoff measure must be nonnegative");
          let total: number = roundoff;
          for (let i: number = 0; i < width; i++) {
            const component: number = root.sum[i]!;
            const weight: number = weights[i]!;
            if (component === 0 || weight === 0) continue;
            const product: number = component * weight;
            const bound: number =
              product === Number.MAX_VALUE
                ? Infinity
                : AutoMovieCoreMath.adjacentFloat64(product, true);
            total = upperAirborneQuadratureSum(total, bound);
          }
          return total;
        },
        worst: (): IPlace => {
          interface IBest {
            readonly place: IPlace | undefined;
            readonly largest: number;
          }
          function visit(
            best: IBest,
            node: INode,
            bound: number,
            branches: readonly IBranch[],
          ): IBest {
            if (
              bound < best.largest ||
              (bound === best.largest &&
                best.place !== undefined &&
                node.start >= best.place.leaf.start)
            )
              return best;
            if (node.kind === "leaf") {
              const score: number = weightAirborneQuadrature(node.sum, weights);
              return score > best.largest ||
                (score === best.largest &&
                  (best.place === undefined ||
                    node.start < best.place.leaf.start))
                ? { place: { leaf: node, branches }, largest: score }
                : best;
            }
            const left: number = weightAirborneQuadrature(node.left.maximum, weights);
            const right: number = weightAirborneQuadrature(node.right.maximum, weights);
            const path: readonly IBranch[] = [...branches, node];
            return left > right ||
              (left === right && node.left.start <= node.right.start)
              ? visit(visit(best, node.left, left, path), node.right, right, path)
              : visit(visit(best, node.right, right, path), node.left, left, path);
          }
          return visit(
            { place: undefined, largest: -1 },
            root,
            weightAirborneQuadrature(root.maximum, weights),
            [],
          ).place!;
        },
      };
    },
    replace: (
      root: INode,
      { leaf: old, branches }: IPlace,
      leftPanel: Panel,
      rightPanel: Panel,
    ): INode => {
      if (
        (branches[0] ?? old) !== root ||
        branches.some(
          ({ left, right }: IBranch, i: number): boolean =>
            left !== (branches[i + 1] ?? old) &&
            right !== (branches[i + 1] ?? old),
        )
      )
        throw new Error("Only a live quadrature panel can be replaced");
      const left: ILeaf = leaf(leftPanel, [...components(leftPanel.error)]);
      const right: ILeaf = leaf(rightPanel, [...components(rightPanel.error)]);
      const length: number = old.value.length;
      let node: INode = join(left, right, length);
      let replaced: INode = old;
      for (let i: number = branches.length - 1; i >= 0; i--) {
        const branch: IBranch = branches[i]!;
        node =
          branch.left === replaced
            ? join(node, branch.right, length)
            : join(branch.left, node, length);
        replaced = branch;
      }
      return node;
    },
  };
}
