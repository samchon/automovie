import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";

export namespace solveXpbdArticulationResponse {
  export function prepareFactor(h: number): (tree: ITree) => IFactor | null {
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
          axis.locked === true ? ZERO : multiply(child, axis.column),
        );
        const held: number[][] = edge.axes.map((axis: IAxis): number[] =>
          axis.locked === true ? multiply(child, axis.column) : ZERO,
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
                          dot(row.column, column) + (k === l ? damping[k]! : 0),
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

  export function preparePropagate(
    tree: ITree,
    factored: IFactor,
    drive: boolean,
  ): (external?: IExternal, joint?: IJointImpulse) => IResponse {
    // A locked axis moves by its prescribed rate change (with the motors'
    // impulses, else none).
    const prescriptions: readonly number[][] = tree.edges.map(
      (edge: IEdge, index: number): number[] =>
        edge.axes.map((axis: IAxis, k: number): number =>
          axis.locked === true && drive
            ? factored.edges[index]!.impulse[k]!
            : 0,
        ),
    );
    return (external, joint) => {
      const bias: number[][] = tree.states.map((): number[] => ZERO);
      if (external !== undefined)
        bias[external.state] = external.impulse.map(
          (value: number): number => -value,
        );
      const drives: number[][] = new Array<number[]>(tree.edges.length);
      for (let index: number = tree.edges.length - 1; index >= 0; --index) {
        const edge: IEdge = tree.edges[index]!;
        const f: IEdgeFactor = factored.edges[index]!;
        // The child's articulated momentum gains `I^A s` times a locked axis's
        // prescribed rate change before the free axes and the parent read it.
        const prescribed: number[] = prescriptions[index]!;
        const child: number[] = bias[edge.child]!.map(
          (value: number, r: number): number => {
            let sum: number = value;
            for (let k: number = 0; k < prescribed.length; ++k)
              sum += f.held[k]![r]! * prescribed[k]!;
            return sum;
          },
        );
        const d: number[] = f.solve(
          edge.axes.map((axis: IAxis, k: number): number =>
            axis.locked === true
              ? prescribed[k]!
              : (drive ? f.impulse[k]! : 0) +
                (joint !== undefined && joint.edge === index && joint.axis === k
                  ? joint.impulse
                  : 0) -
                dot(axis.column, child),
          ),
        );
        drives[index] = d;
        bias[edge.parent] = bias[edge.parent]!.map(
          (value: number, r: number): number => {
            let sum: number = value + child[r]!;
            for (let k: number = 0; k < d.length; ++k) sum += f.u[k]![r]! * d[k]!;
            return sum;
          },
        );
      }
      const change: number[][] = tree.states.map((): number[] => ZERO);
      if (factored.root !== undefined)
        change[0] = factored.root(
          bias[0]!.map((value: number): number => -value),
        );
      const rates: number[][] = new Array<number[]>(tree.edges.length);
      tree.edges.forEach((edge: IEdge, index: number): void => {
        const f: IEdgeFactor = factored.edges[index]!;
        const from: number[] = change[edge.parent]!;
        const rate: number[] = drives[index]!.map(
          (value: number, k: number): number => value - dot(f.gain[k]!, from),
        );
        rates[index] = rate;
        change[edge.child] = from.map((value: number, r: number): number => {
          let sum: number = value;
          edge.axes.forEach((axis: IAxis, k: number): void => {
            sum += axis.column[r]! * rate[k]!;
          });
          return sum;
        });
      });
      return { change, rates };
    };
  }

  export function spatialInertia(
    body: AutoMovieEngineXpbdBody,
    origin: IAutoMovieVector3,
  ): number[] {
    const result: number[] = new Array<number>(36).fill(0);
    if (!body.dynamic) return result;
    const m: number = body.mass();
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      body.center,
      origin,
    );
    const offset: number[] = [c.x, c.y, c.z];
    const cross: number[] = [0, -c.z, c.y, c.z, 0, -c.x, -c.y, c.x, 0];
    const inertia: (v: IAutoMovieVector3) => IAutoMovieVector3 =
      body.prepareWorldInertia();
    const square: number = AutoMovieEngineVector3.dot(c, c);
    for (let col: number = 0; col < 3; ++col) {
      const rotational: IAutoMovieVector3 = inertia(AXES[col]!);
      const values: number[] = [rotational.x, rotational.y, rotational.z];
      for (let row: number = 0; row < 3; ++row) {
        const shift: number =
          (row === col ? square : 0) -
          offset[row]! * offset[col]!;
        result[row * 6 + col] = values[row]! + m * shift;
        result[row * 6 + col + 3] = m * cross[row * 3 + col]!;
        result[(row + 3) * 6 + col] = m * cross[col * 3 + row]!;
        result[(row + 3) * 6 + col + 3] = row === col ? m : 0;
      }
    }
    return result;
  }

  export function pointChange(
    change: readonly number[],
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      { x: change[3]!, y: change[4]!, z: change[5]! },
      AutoMovieEngineVector3.cross(
        { x: change[0]!, y: change[1]!, z: change[2]! },
        point,
      ),
    );
  }

  /*
   * A row-major 6x6 matrix times a 6-vector.
   */
  function multiply(matrix: readonly number[], v: readonly number[]): number[] {
    return SIX.map((r: number): number => {
      let sum: number = 0;
      for (let k: number = 0; k < 6; ++k) sum += matrix[r * 6 + k]! * v[k]!;
      return sum;
    });
  }

  /*
   * The dot product of two equal-length arrays.
   */
  function dot(a: readonly number[], b: readonly number[]): number {
    let sum: number = 0;
    for (let k: number = 0; k < a.length; ++k) sum += a[k]! * b[k]!;
    return sum;
  }

  /*
   * The spatial coordinates' indices.
   */
  const SIX: readonly number[] = [0, 1, 2, 3, 4, 5];

  /*
   * The zero spatial vector; never mutated, every update builds a new array.
   */
  const ZERO: number[] = [0, 0, 0, 0, 0, 0];

  /*
   * The 3x3 identity's columns.
   */
  const AXES: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
}

type ITree = AutoMovieEngineXpbdArticulation.ITree;
type IFactor = AutoMovieEngineXpbdArticulation.IFactor;
type IState = AutoMovieEngineXpbdArticulation.IState;
type IEdgeFactor = AutoMovieEngineXpbdArticulation.IEdgeFactor;
type IEdge = AutoMovieEngineXpbdArticulation.IEdge;
type IAxis = AutoMovieEngineXpbdArticulation.IAxis;
type IExternal = AutoMovieEngineXpbdArticulation.IExternal;
type IJointImpulse = AutoMovieEngineXpbdArticulation.IJointImpulse;
type IResponse = AutoMovieEngineXpbdArticulation.IResponse;
