import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { prepareDenseSolver } from "../dense-linear-algebra/prepareDenseSolver";
import { displaceXpbdBody } from "../xpbd-dynamics/displaceXpbdBody";
import type { IProjectXpbdJointTreeJoint } from "./IProjectXpbdJointTreeJoint";
import type { IProjectXpbdJointTreeJointRows } from "./IProjectXpbdJointTreeJointRows";
import type { IProjectXpbdJointTreeNode } from "./IProjectXpbdJointTreeNode";
import type { IProjectXpbdJointTreeStep } from "./IProjectXpbdJointTreeStep";
import { bodyProjectXpbdJointTreeNode } from "./bodyProjectXpbdJointTreeNode";
import { transposeProjectXpbdJointTree } from "./transposeProjectXpbdJointTree";

/**
 * Prepare one substep's Newton steps, its mass blocks given.
 */
export function prepareProjectXpbdJointTreeStep(
  body: AutoMovieCoreXpbdBody,
  joints: readonly IProjectXpbdJointTreeJoint[],
  root: number[][] | undefined,
  masses: readonly number[][][],
  trace: number,
): (
  rows: readonly IProjectXpbdJointTreeJointRows[],
) => IProjectXpbdJointTreeStep | null {
  return (
    rows: readonly IProjectXpbdJointTreeJointRows[],
  ): IProjectXpbdJointTreeStep | null => {
    const nodes: IProjectXpbdJointTreeNode[] = [
      ...(root === undefined ? [] : [bodyProjectXpbdJointTreeNode(body, root, -1, [])]),
      ...joints.flatMap((
        joint: IProjectXpbdJointTreeJoint,
        j: number,
      ): IProjectXpbdJointTreeNode[] => {
        const { parent, child, right }: IProjectXpbdJointTreeJointRows =
          rows[j]!;
        return [
          {
            matrix: right.map((): number[] => right.map((): number => 0)),
            right: [...right],
            parent: joint.parent,
            // The joint's rows on its parent body: H_{joint, parent} = J_p.
            coupling: joint.parent < 0 ? [] : parent,
          },
          // The child body hangs from the joint: H_{child, joint} = J_c^T.
          bodyProjectXpbdJointTreeNode(joint.body, masses[j]!, joint.index, transposeProjectXpbdJointTree(child)),
        ];
      }),
    ];

    // Leaves first: every node after its parent, so the reverse eliminates
    // each node into its parent before the parent is eliminated.
    const solves: (((right: readonly number[]) => number[]) | null)[] = [];
    for (let i: number = nodes.length - 1; i >= 0; --i) {
      const node: IProjectXpbdJointTreeNode = nodes[i]!;
      const factor: ((right: readonly number[]) => number[]) | null =
        prepareDenseSolver(node.matrix);
      if (factor === null) return null;
      solves[i] = factor;
      if (node.parent < 0) continue;
      const up: IProjectXpbdJointTreeNode = nodes[node.parent]!;
      // A^-1 B, column by column, and A^-1 r.
      const columns: number[][] = up.matrix.map(
        (_: number[], c: number): number[] =>
          factor(node.coupling.map((row: number[]): number => row[c]!)),
      );
      const own: number[] = factor(node.right);
      for (let a: number = 0; a < up.matrix.length; ++a) {
        for (let b: number = 0; b < up.matrix.length; ++b) {
          let sum: number = 0;
          for (let k: number = 0; k < node.coupling.length; ++k)
            sum += node.coupling[k]![a]! * columns[b]![k]!;
          up.matrix[a]![b]! -= sum;
        }
        let sum: number = 0;
        for (let k: number = 0; k < node.coupling.length; ++k)
          sum += node.coupling[k]![a]! * own[k]!;
        up.right[a]! -= sum;
      }
    }
    // Roots down: x_i = A_i^-1 (r_i - B_i x_parent).
    const x: number[][] = [];
    for (const [i, node] of nodes.entries()) {
      const known: number[] =
        node.parent < 0
          ? node.right
          : node.right.map(
              (value: number, k: number): number =>
                value -
                node.coupling[k]!.reduce(
                  (sum: number, entry: number, c: number): number =>
                    sum + entry * x[node.parent]![c]!,
                  0,
                ),
            );
      x.push(solves[i]!(known));
    }
    // The decrement 1/2 dx^T M dx over trace(M), MuJoCo's `inertiaScale`.
    let energy: number = 0;
    for (const [i, node] of nodes.entries()) {
      if (node.mass === undefined) continue;
      const d: number[] = x[i]!;
      for (let a: number = 0; a < 6; ++a)
        for (let b: number = 0; b < 6; ++b)
          energy += d[a]! * node.mass[a]![b]! * d[b]!;
    }
    return {
      decrement: trace > 0 ? (0.5 * energy) / trace : 0,
      apply: (): void =>
        nodes.forEach((node: IProjectXpbdJointTreeNode, i: number): void => {
          if (node.body === undefined) return;
          const d: number[] = x[i]!;
          displaceXpbdBody(
            node.body,
            { x: d[0]!, y: d[1]!, z: d[2]! },
            { x: d[3]!, y: d[4]!, z: d[5]! },
          );
        }),
    };
  };
}
