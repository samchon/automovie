import { dotXpbdSupportRows } from "../xpbd-support/dotXpbdSupportRows";
import type { IXpbdArticulationPropagationAxis } from "./IXpbdArticulationPropagationAxis";
import type { IXpbdArticulationPropagationEdge } from "./IXpbdArticulationPropagationEdge";
import type { IXpbdArticulationPropagationEdgeFactor } from "./IXpbdArticulationPropagationEdgeFactor";
import type { IXpbdArticulationPropagationExternal } from "./IXpbdArticulationPropagationExternal";
import type { IXpbdArticulationPropagationFactor } from "./IXpbdArticulationPropagationFactor";
import type { IXpbdArticulationPropagationJointImpulse } from "./IXpbdArticulationPropagationJointImpulse";
import type { IXpbdArticulationPropagationResponse } from "./IXpbdArticulationPropagationResponse";
import type { IXpbdArticulationPropagationTree } from "./IXpbdArticulationPropagationTree";
import { xpbdZeroSpatialVector } from "./xpbdZeroSpatialVector";

/** Read velocity changes for an impulse through a prepared tree factor. */
export function prepareXpbdArticulationPropagation(
  tree: IXpbdArticulationPropagationTree,
  factored: IXpbdArticulationPropagationFactor,
  drive: boolean,
): (
  external?: IXpbdArticulationPropagationExternal,
  joint?: IXpbdArticulationPropagationJointImpulse,
) => IXpbdArticulationPropagationResponse {
  // A locked axis moves by its prescribed rate change (with the motors'
  // impulses, else none).
  const prescriptions: readonly number[][] = tree.edges.map(
    (edge: IXpbdArticulationPropagationEdge, index: number): number[] =>
      edge.axes.map(
        (axis: IXpbdArticulationPropagationAxis, k: number): number =>
          axis.locked === true && drive ? factored.edges[index]!.impulse[k]! : 0,
      ),
  );
  return (external, joint) => {
    const bias: number[][] = tree.states.map(
      (): number[] => xpbdZeroSpatialVector,
    );
    if (external !== undefined)
      bias[external.state] = external.impulse.map(
        (value: number): number => -value,
      );
    const drives: number[][] = new Array<number[]>(tree.edges.length);
    for (let index: number = tree.edges.length - 1; index >= 0; --index) {
      const edge: IXpbdArticulationPropagationEdge = tree.edges[index]!;
      const f: IXpbdArticulationPropagationEdgeFactor = factored.edges[index]!;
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
        edge.axes.map((
          axis: IXpbdArticulationPropagationAxis,
          k: number,
        ): number =>
          axis.locked === true
            ? prescribed[k]!
            : (drive ? f.impulse[k]! : 0) +
              (joint !== undefined && joint.edge === index && joint.axis === k
                ? joint.impulse
                : 0) -
              dotXpbdSupportRows(axis.column, child),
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
    const change: number[][] = tree.states.map(
      (): number[] => xpbdZeroSpatialVector,
    );
    if (factored.root !== undefined)
      change[0] = factored.root(
        bias[0]!.map((value: number): number => -value),
      );
    const rates: number[][] = new Array<number[]>(tree.edges.length);
    tree.edges.forEach((
      edge: IXpbdArticulationPropagationEdge,
      index: number,
    ): void => {
      const f: IXpbdArticulationPropagationEdgeFactor = factored.edges[index]!;
      const from: number[] = change[edge.parent]!;
      const rate: number[] = drives[index]!.map(
        (value: number, k: number): number => value - dotXpbdSupportRows(f.gain[k]!, from),
      );
      rates[index] = rate;
      change[edge.child] = from.map((value: number, r: number): number => {
        let sum: number = value;
        edge.axes.forEach((
          axis: IXpbdArticulationPropagationAxis,
          k: number,
        ): void => {
          sum += axis.column[r]! * rate[k]!;
        });
        return sum;
      });
    });
    return { change, rates };
  };
}
