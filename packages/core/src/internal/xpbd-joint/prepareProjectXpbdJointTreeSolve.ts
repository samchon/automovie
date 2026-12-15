import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { IProjectXpbdJointTreeJoint } from "./IProjectXpbdJointTreeJoint";
import type { IProjectXpbdJointTreeJointRows } from "./IProjectXpbdJointTreeJointRows";
import type { IProjectXpbdJointTreeStep } from "./IProjectXpbdJointTreeStep";
import type { IProjectXpbdJointTreeVisit } from "./IProjectXpbdJointTreeVisit";
import { massProjectXpbdJointTree } from "./massProjectXpbdJointTree";
import { prepareProjectXpbdJointTreeStep } from "./prepareProjectXpbdJointTreeStep";

/**
 * Prepare the Newton steps over one tree: its nodes are each dynamic body (6)
 * and each joint (its rows), the root body first, then each joint followed by
 * its child body, so joint `j`'s node is `base + 2 j` and its child's the next.
 * A substep fixes the bodies' mass blocks, and a step of it is the KKT system
 * over the tree eliminated leaves first and back-substituted, with its
 * decrement; none when a block is singular.
 */
export function prepareProjectXpbdJointTreeSolve(
  top: AutoMovieCoreXpbdArticulation.INode,
  order: readonly IProjectXpbdJointTreeVisit[],
): () => (
  rows: readonly IProjectXpbdJointTreeJointRows[],
) => IProjectXpbdJointTreeStep | null {
  const base: number = top.body.dynamic ? 1 : 0;
  const joints: IProjectXpbdJointTreeJoint[] = order.map(
    (v: IProjectXpbdJointTreeVisit, j: number): IProjectXpbdJointTreeJoint => ({
      body: v.child,
      index: base + 2 * j,
      // A joint's parent is its parent body when that is dynamic, else none
      // (the fixed base).
      parent: v.above >= 0 ? base + 2 * v.above + 1 : base === 1 ? 0 : -1,
    }),
  );
  return (): ((
    rows: readonly IProjectXpbdJointTreeJointRows[],
  ) => IProjectXpbdJointTreeStep | null) => {
    const root: number[][] | undefined =
      base === 1 ? massProjectXpbdJointTree(top.body) : undefined;
    const masses: number[][][] = joints.map(
      (joint: IProjectXpbdJointTreeJoint): number[][] =>
        massProjectXpbdJointTree(joint.body),
    );
    let trace: number = 0;
    for (const block of [...(root === undefined ? [] : [root]), ...masses])
      for (let a: number = 0; a < 6; ++a) trace += block[a]![a]!;
    return prepareProjectXpbdJointTreeStep(
      top.body,
      joints,
      root,
      masses,
      trace,
    );
  };
}
