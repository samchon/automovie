import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { prepareSolveTree } from "./prepareSolveTree";

/*
 * The joint motors' velocity pass over whole articulations, by the
 * articulated-body algorithm (Featherstone 2008, "Rigid Body Dynamics
 * Algorithms", chapter 7) in its impulse form (`AutoMovieEngineXpbdArticulation`).
 *
 * The world's joints form a forest: a joint is a tree edge when its child is
 * dynamic, has no parent edge yet and lies in another tree than its parent; a
 * kinematic parent is a fixed base. Each edge's motion subspace `S` is the
 * rotation about its anchor along its profile's free axes. A motor on axis `k`
 * is the backward-Euler damper `mu_k = h c_k (s_k - qd_k')` on the axis's
 * relative angular velocity after the pass, which enters the algorithm as the
 * joint-space term `D = S^T I^A S + diag(h c)` with the joint impulse `h c (s -
 * qd)`, so each motor meets the inertia of everything it really moves and every
 * attachment's velocity is kept. A tree pressed onto something that is not
 * dynamic is held at those supports in the same solve
 * (`solveXpbdArticulationContacts`). A motor whose impulse exceeds its cap `tau
 * h` is held at the cap and the tree solved again, at most once more per motor.
 * An axis whose rate after the solve carries its joint out of the joint's
 * admitted set over the substep is locked, its rate prescribed to zero
 * (Featherstone 2008, section 7.3), and the tree solved again the same way, so
 * a limit is held in the velocity pass rather than only restored by the
 * position pass after the prediction has stepped past it.
 */

/**
 * Solve every motor-driven tree's motors at once and return the joints
 * outside the forest (closing a loop or with a kinematic child), which the
 * caller solves pair by pair.
 * @param h The substep, seconds.
 * @returns One pass over the world's joints, in creation order, with the
 * step's contacts for the trees' supports, giving the joints outside the
 * forest, in creation order. A root body carries the task its tree's supports
 * should meet and their cascade's warm start, which begins with its first
 * task.
 */
export function prepareXpbdArticulationMotors(
  h: number,
): (
  roots: readonly AutoMovieEngineXpbdArticulation.INode[],
  patches: AutoMovieEngineXpbdWorld.IPatches,
) => void {
  const solveTree: ReturnType<typeof prepareSolveTree> = prepareSolveTree(h);
  return (roots, patches) => {
    for (const node of roots) {
      const { body }: AutoMovieEngineXpbdArticulation.INode = node;
      if (body.rootTask !== undefined && body.activeSet === undefined)
        body.activeSet = { first: [], second: [] };
      solveTree(node, patches, body.rootTask, body.activeSet);
    }
  };
}
