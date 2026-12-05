import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { applyXpbdArticulationVelocityChange } from "./applyXpbdArticulationVelocityChange";
import { commitXpbdArticulationSupport } from "./commitXpbdArticulationSupport";
import { prepareSolveXpbdArticulationContacts } from "./prepareSolveXpbdArticulationContacts";
import { prepareXpbdArticulationFactor } from "./prepareXpbdArticulationFactor";
import { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";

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
 * Parameter h: The substep, seconds.
 * Returns: One pass over the world's joints, in creation order, with the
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

/**
 * Solve one tree's motors, from its root.
 */
function prepareSolveTree(
  h: number,
): (
  top: AutoMovieEngineXpbdArticulation.INode,
  patches: AutoMovieEngineXpbdWorld.IPatches,
  task: AutoMovieEngineXpbdWorld.IRootTask | undefined,
  warm: AutoMovieEngineXpbdSupportRows.IWarm | undefined,
) => void {
  const factor: ReturnType<
    typeof prepareXpbdArticulationFactor
  > = prepareXpbdArticulationFactor(h);
  const solve: ReturnType<typeof prepareSolveXpbdArticulationContacts> =
    prepareSolveXpbdArticulationContacts(h);
  const clamp: ReturnType<typeof prepareClamp> = prepareClamp(h);
  const lock: ReturnType<typeof prepareLock> = prepareLock(h);
  return (top, patches, task, warm) => {
    const tree: AutoMovieEngineXpbdArticulation.ITree = top.readTree!();
    if (
      !tree.edges.some((edge: AutoMovieEngineXpbdArticulation.IEdge): boolean =>
        edge.axes.some(
          (axis: AutoMovieEngineXpbdArticulation.IAxis): boolean =>
            axis.motor !== undefined,
        ),
      )
    )
      return;
    let held: AutoMovieEngineXpbdArticulation.IHeld;
    let factored: AutoMovieEngineXpbdArticulation.IFactor | null;
    do {
      factored = factor(tree);
      if (factored === null) return;
      held = solve(
        tree,
        factored,
        prepareXpbdArticulationPropagation(tree, factored, true)(),
        patches,
        task,
        warm,
      );
    } while (
      clamp(tree, factored, held.response) ||
      lock(tree, held.response)
    );
    commitXpbdArticulationSupport(held);
    applyXpbdArticulationVelocityChange(tree, held.response);
  };
}

/**
 * Hold every free motor whose impulse `b - h c qd'` exceeds its cap on that
 * impulse's direction at the cap; true when any was newly held.
 */
function prepareClamp(
  h: number,
): (
  tree: AutoMovieEngineXpbdArticulation.ITree,
  factored: AutoMovieEngineXpbdArticulation.IFactor,
  response: AutoMovieEngineXpbdArticulation.IResponse,
) => boolean {
  const capOf: (
    motor: AutoMovieEngineXpbdJoint.IMotor,
    impulse: number,
  ) => number = AutoMovieEngineXpbdJoint.prepareCap(h);
  return (tree, factored, response) => {
    let clamped: boolean = false;
    tree.edges.forEach(
      (edge: AutoMovieEngineXpbdArticulation.IEdge, e: number): void => {
        const f: AutoMovieEngineXpbdArticulation.IEdgeFactor =
          factored.edges[e]!;
        edge.axes.forEach(
          (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
            if (
              axis.motor === undefined ||
              axis.fixed !== undefined ||
              axis.locked === true
            )
              return;
            const mu: number =
              f.impulse[k]! - f.damping[k]! * response.rates[e]![k]!;
            const cap: number = capOf(axis.motor, mu);
            if (Math.abs(mu) > cap) {
              axis.fixed = Math.sign(mu) * cap;
              clamped = true;
            }
          },
        );
      },
    );
    return clamped;
  };
}

/**
 * Lock every free axis whose rate after the solve carries its coordinate onto
 * or past one of its bounds over the substep (`reachesXpbdJointBound`), so an
 * axis moving outward at its limit is held at zero rate (prescribed motion,
 * Featherstone 2008, section 7.3; a joint limit enforced once the joint
 * reaches it moving outward, Kokkevis 2004, "Practical physics for
 * articulated characters", Game Developers Conference) and the tree solved
 * again, at most once more per newly locked axis (the caps' loop). True when
 * any axis was newly locked.
 */
function prepareLock(
  h: number,
): (
  tree: AutoMovieEngineXpbdArticulation.ITree,
  response: AutoMovieEngineXpbdArticulation.IResponse,
) => boolean {
  return (tree, response) => {
    let locked: boolean = false;
    tree.edges.forEach(
      (edge: AutoMovieEngineXpbdArticulation.IEdge, e: number): void => {
        const joint: AutoMovieEngineXpbdJoint = edge.joint;
        const relative: IAutoMovieQuaternion = joint.relation();
        const angles: readonly number[] | undefined =
          joint.chart !== undefined &&
          joint.joint.range === undefined &&
          edge.axes.some(
            (axis) => axis.locked !== true && axis.fixed === undefined,
          )
            ? joint.chart.nearest(relative)
            : undefined;
        edge.axes.forEach(
          (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
            if (axis.locked === true || axis.fixed !== undefined) return;
            const fixed: AutoMovieEngineXpbdJoint.IAxis = joint.axes[k]!;
            const q: number | null = fixed.coordinate(relative, angles);
            const rate: number = axis.present + response.rates[e]![k]!;
            if (q !== null && fixed.reaches(q + rate * h)) {
              axis.locked = true;
              locked = true;
            }
          },
        );
      },
    );
    return locked;
  };
}
