import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { dotXpbdSupportRows } from "../xpbd-support/dotXpbdSupportRows";
import { xpbdZeroSpatialVector } from "./xpbdZeroSpatialVector";

/** Bind the articulated inertia and axis drive factors of a tree. */
export function prepareXpbdArticulationFactor(h: number): (tree: ITree) => IFactor | null {
  return (tree) => {
    const inertia: number[][] = tree.states.map(
      (state: IState): number[] => state.own,
    );
    const edges: IEdgeFactor[] = new Array<IEdgeFactor>(tree.edges.length);
    for (let index: number = tree.edges.length - 1; index >= 0; --index) {
      const edge: IEdge = tree.edges[index]!;
      const child: number[] = inertia[edge.child]!;
      // A locked axis leaves `S`: its column carries no articulated inertia
      // (`U` zero), its row of `D` is the identity, so `D^-1` returns its
      // prescribed rate, and the child's momentum along it is `held`.
      const u: number[][] = edge.axes.map((axis: IAxis): number[] =>
        axis.locked === true ? xpbdZeroSpatialVector : multiply(child, axis.column),
      );
      const held: number[][] = edge.axes.map((axis: IAxis): number[] =>
        axis.locked === true ? multiply(child, axis.column) : xpbdZeroSpatialVector,
      );
      const damping: number[] = edge.axes.map((axis: IAxis): number =>
        axis.motor !== undefined &&
        axis.fixed === undefined &&
        axis.locked !== true
          ? h * axis.motor.damping
          : 0,
      );
      // A locked axis's prescribed rate change brings its rate to zero.
      const impulse: number[] = edge.axes.map((axis: IAxis, k: number): number =>
        axis.locked === true
          ? -axis.present
          : (axis.fixed ??
            (axis.motor !== undefined
              ? damping[k]! * (axis.motor.speed - axis.present)
              : 0)),
      );
      const solve: AutoMovieEngineXpbdArticulation.Solve | null =
        edge.axes.length === 0
          ? (right: readonly number[]): number[] => [...right]
          : AutoMovieEngineMath.prepareLinearSystem(
              edge.axes.map((row: IAxis, k: number): number[] =>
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
      const columns: number[][] = SIX.map((m: number): number[] =>
        solve(u.map((column: number[]): number => column[m]!)),
      );
      const gain: number[][] = edge.axes.map(
        (_: IAxis, k: number): number[] =>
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
    const root: AutoMovieEngineXpbdArticulation.Solve | null =
      AutoMovieEngineMath.prepareLinearSystem(
        SIX.map((r: number): number[] => inertia[0]!.slice(r * 6, r * 6 + 6)),
      );
    return root === null ? null : { edges, root };
  };
}

/**
 * A row-major 6x6 matrix times a 6-vector.
 */
function multiply(matrix: readonly number[], v: readonly number[]): number[] {
  return SIX.map((r: number): number => {
    let sum: number = 0;
    for (let k: number = 0; k < 6; ++k) sum += matrix[r * 6 + k]! * v[k]!;
    return sum;
  });
}

/**
 * The spatial coordinates' indices.
 */
const SIX: readonly number[] = [0, 1, 2, 3, 4, 5];

type ITree = AutoMovieEngineXpbdArticulation.ITree;
type IFactor = AutoMovieEngineXpbdArticulation.IFactor;
type IState = AutoMovieEngineXpbdArticulation.IState;
type IEdgeFactor = AutoMovieEngineXpbdArticulation.IEdgeFactor;
type IEdge = AutoMovieEngineXpbdArticulation.IEdge;
type IAxis = AutoMovieEngineXpbdArticulation.IAxis;
