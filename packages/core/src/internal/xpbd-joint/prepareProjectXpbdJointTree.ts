import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { IProjectXpbdJointTreeJointRows } from "./IProjectXpbdJointTreeJointRows";
import type { IProjectXpbdJointTreeStep } from "./IProjectXpbdJointTreeStep";
import type { IProjectXpbdJointTreeVisit } from "./IProjectXpbdJointTreeVisit";
import { PROJECT_XPBD_JOINT_TREE_ITERATIONS } from "./PROJECT_XPBD_JOINT_TREE_ITERATIONS";
import { PROJECT_XPBD_JOINT_TREE_TOLERANCE } from "./PROJECT_XPBD_JOINT_TREE_TOLERANCE";
import { prepareProjectXpbdJointTreeSolve } from "./prepareProjectXpbdJointTreeSolve";
import { prepareRowsOf } from "./prepareRowsOf";
import { visitProjectXpbdJointTree } from "./visitProjectXpbdJointTree";

/*
 * The joints' position pass over one articulation at once: every joint's anchor
 * rows and its coordinate rows (each locked coordinate, each free one past a
 * bound) are solved together as one constrained projection, the least
 * mass-weighted displacement `min 1/2 dx^T M dx` with `J dx = -C`, by Baraff's
 * linear-time elimination of `[M J^T; J 0]` over the tree whose nodes are the
 * bodies (6 rows: translation of the centre, rotation) and the joints (3 anchor
 * rows and the coordinate rows), eliminated leaves first with no fill-in
 * (Baraff 1996, "Linear-time dynamics using Lagrange multipliers", SIGGRAPH;
 * the direct tree solve of position constraints, Deul, Kugelstadt, Weiler and
 * Bender 2018, "Direct position-based solver for stiff rods"). A light segment
 * between heavy ones (the neck between the chest and the head, a forearm, a
 * digit) is no longer moved again by each neighbour's own correction, as one
 * sweep joint by joint leaves it. The rows are linearised at the present poses
 * and the projection repeated (Newton's method), each step's rows read at the
 * poses the last one left: the anchors always, a joint's limit row while the
 * joint lies outside its admitted set, as MuJoCo instantiates a joint limit
 * only while its distance is below its margin, zero by default
 * (google-deepmind/mujoco, `src/engine/engine_core_constraint.c`,
 * `mj_instantiateLimit`, lines 1312-1325 at commit
 * c6ac13326758a41e3c04c07ef7e7afb38d50b1ea, Apache-2.0, Copyright 2021 DeepMind
 * Technologies Limited). The loop ends by MuJoCo's Newton termination
 * (`src/engine/engine_solver.c`, lines 508-517, 3961-3962 and 4068-4080 at the
 * same commit): once the step's Newton decrement, `1/2 scale a^T M a` with
 * `scale` the inverse trace of the inertia (`inertiaScale`), falls below the
 * solver tolerance (`opt.tolerance`, 1e-8, `src/engine/engine_init.c` line 60),
 * or after the iteration cap (`opt.iterations`, 100, line 95). A position step
 * `dx` over the substep `h` is the acceleration `a = dx / h^2`, as a positional
 * multiplier is the force `f = lambda n / h^2` (Mueller, Macklin, Chentanez,
 * Jeschke and Kim 2020, section 3.3).
 *
 * Anchor row: `C = (c_p + r_p) - (c_c + r_c)`, `J_p = [E | -[r_p]x]`, `J_c =
 * [-E | [r_c]x]` on `(dx, dtheta)`. Coordinate row: with `e` the turn that
 * carries the child's anchor frame into its admitted rotation relative to the
 * parent's (`projectPhysicalJointRotation`) and `d_i` the dual of the joint's
 * motion-subspace basis (`prepareRowsOf`), `d_i . (dtheta_c - dtheta_p) = d_i . e`.
 */

/**
 * Prepare the projection of one tree's joints onto their anchors and admitted
 * rotations.
 * @param top The root node of the tree
 * (`buildXpbdArticulationForest`), which holds while no body of it
 * turns dynamic or kinematic; its reader projects the tree at its present
 * poses, given the substep's fourth power.
 */
export function prepareProjectXpbdJointTree(
  top: AutoMovieCoreXpbdArticulation.INode,
): (acceleration: number) => void {
  const order: IProjectXpbdJointTreeVisit[] = visitProjectXpbdJointTree(top);
  const prepareRows = order.map(prepareRowsOf);
  const prepareStep: () => (
    rows: readonly IProjectXpbdJointTreeJointRows[],
  ) => IProjectXpbdJointTreeStep | null =
    prepareProjectXpbdJointTreeSolve(top, order);
  return (acceleration): void => {
    const rowsOf: (() => IProjectXpbdJointTreeJointRows)[] = prepareRows.map(
      (prepare) => prepare(),
    );
    const solve: (
      rows: readonly IProjectXpbdJointTreeJointRows[],
    ) => IProjectXpbdJointTreeStep | null =
      prepareStep();
    for (
      let iteration: number = 0;
      iteration < PROJECT_XPBD_JOINT_TREE_ITERATIONS;
      ++iteration
    ) {
      const step: IProjectXpbdJointTreeStep | null = solve(
        rowsOf.map(
          (
            read: () => IProjectXpbdJointTreeJointRows,
          ): IProjectXpbdJointTreeJointRows =>
            read(),
        ),
      );
      if (step === null) return;
      if (step.decrement / acceleration < PROJECT_XPBD_JOINT_TREE_TOLERANCE)
        return;
      step.apply();
    }
  };
}
