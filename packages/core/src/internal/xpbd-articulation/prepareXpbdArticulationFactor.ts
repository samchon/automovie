import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import { prepareDenseSolver } from "../dense-linear-algebra/prepareDenseSolver";
import { dotXpbdSupportRows } from "../xpbd-support/dotXpbdSupportRows";
import type { IXpbdArticulationFactor } from "./IXpbdArticulationFactor";
import type { IXpbdArticulationFactorAxis } from "./IXpbdArticulationFactorAxis";
import type { IXpbdArticulationFactorEdge } from "./IXpbdArticulationFactorEdge";
import type { IXpbdArticulationFactorEdgeFactor } from "./IXpbdArticulationFactorEdgeFactor";
import type { IXpbdArticulationFactorState } from "./IXpbdArticulationFactorState";
import type { IXpbdArticulationFactorTree } from "./IXpbdArticulationFactorTree";
import { XPBD_ARTICULATION_FACTOR_SIX } from "./XPBD_ARTICULATION_FACTOR_SIX";
import { multiplyXpbdArticulationFactor } from "./multiplyXpbdArticulationFactor";
import { xpbdZeroSpatialVector } from "./xpbdZeroSpatialVector";

/** Bind the articulated inertia and axis drive factors of a tree. */
export function prepareXpbdArticulationFactor(
  h: number,
): (
  tree: IXpbdArticulationFactorTree,
) => IXpbdArticulationFactor | null {
  return (tree) => {
    const inertia: number[][] = tree.states.map(
      (state: IXpbdArticulationFactorState): number[] => state.own,
    );
    const edges: IXpbdArticulationFactorEdgeFactor[] = new Array<IXpbdArticulationFactorEdgeFactor>(
      tree.edges.length,
    );
    for (let index: number = tree.edges.length - 1; index >= 0; --index) {
      const edge: IXpbdArticulationFactorEdge = tree.edges[index]!;
      const child: number[] = inertia[edge.child]!;
      // A locked axis leaves `S`: its column carries no articulated inertia
      // (`U` zero), its row of `D` is the identity, so `D^-1` returns its
      // prescribed rate, and the child's momentum along it is `held`.
      const u: number[][] = edge.axes.map(
        (axis: IXpbdArticulationFactorAxis): number[] =>
          axis.locked === true
            ? xpbdZeroSpatialVector
            : multiplyXpbdArticulationFactor(child, axis.column),
      );
      const held: number[][] = edge.axes.map(
        (axis: IXpbdArticulationFactorAxis): number[] =>
          axis.locked === true
            ? multiplyXpbdArticulationFactor(child, axis.column)
            : xpbdZeroSpatialVector,
      );
      const damping: number[] = edge.axes.map((
        axis: IXpbdArticulationFactorAxis,
      ): number =>
        axis.motor !== undefined &&
        axis.fixed === undefined &&
        axis.locked !== true
          ? h * axis.motor.damping
          : 0,
      );
      // A locked axis's prescribed rate change brings its rate to zero.
      const impulse: number[] = edge.axes.map((
        axis: IXpbdArticulationFactorAxis,
        k: number,
      ): number =>
        axis.locked === true
          ? -axis.present
          : (axis.fixed ??
            (axis.motor !== undefined
              ? damping[k]! * (axis.motor.speed - axis.present)
              : 0)),
      );
      const solve: AutoMovieCoreXpbdArticulation.Solve | null =
        edge.axes.length === 0
          ? (right: readonly number[]): number[] => [...right]
          : prepareDenseSolver(
              edge.axes.map((
                row: IXpbdArticulationFactorAxis,
                k: number,
              ): number[] =>
                row.locked === true
                  ? u.map((_: number[], l: number): number => (k === l ? 1 : 0))
                  : u.map(
                      (column: number[], l: number): number =>
                        dotXpbdSupportRows(row.column, column) + (k === l ? damping[k]! : 0),
                    ),
              ),
            );
      if (solve === null) return null;
      // Rows of D^-1 U^T, solved one spatial coordinate at a time.
      const columns: number[][] = XPBD_ARTICULATION_FACTOR_SIX.map(
        (m: number): number[] =>
          solve(u.map((column: number[]): number => column[m]!)),
      );
      const gain: number[][] = edge.axes.map(
        (_: IXpbdArticulationFactorAxis, k: number): number[] =>
          columns.map((column: number[]): number => column[k]!),
      );
      edges[index] = { u, held, gain, solve, damping, impulse };
      inertia[edge.parent] = inertia[edge.parent]!.map(
        (value: number, cell: number): number => {
          const r: number = Math.floor(cell / 6);
          const m: number = cell % 6;
          let sum: number = value + child[cell]!;
          for (let k: number = 0; k < u.length; ++k)
            sum -= u[k]![r]! * gain[k]![m]!;
          return sum;
        },
      );
    }
    if (!tree.free) return { edges };
    const root: AutoMovieCoreXpbdArticulation.Solve | null =
      prepareDenseSolver(
        XPBD_ARTICULATION_FACTOR_SIX.map((r: number): number[] =>
          inertia[0]!.slice(r * 6, r * 6 + 6),
        ),
      );
    return root === null ? null : { edges, root };
  };
}
