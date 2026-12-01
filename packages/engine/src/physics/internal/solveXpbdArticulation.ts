import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalJointChart } from "../AutoMovieEnginePhysicalJointChart";
import { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import { readXpbdJointRelation } from "./readXpbdJointRelation";
import { solveXpbdArticulationContacts } from "./solveXpbdArticulationContacts";
import { solveXpbdArticulationResponse } from "./solveXpbdArticulationResponse";
import type { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";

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
export namespace solveXpbdArticulation {
  /*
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
  export function prepareMotors(
    h: number,
  ): (
    joints: readonly AutoMovieEngineXpbdJoint[],
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
  ) => readonly AutoMovieEngineXpbdJoint[] {
    const solveTree: ReturnType<typeof prepareSolveTree> = prepareSolveTree(h);
    return (joints, contacts) => {
      const kept: IForest = forest(joints);
      for (const node of kept.nodes)
        if (node.parent === undefined) {
          const { body }: INode = node;
          if (body.rootTask !== undefined && body.activeSet === undefined)
            body.activeSet = { first: [], second: [] };
          solveTree(node, contacts, body.rootTask, body.activeSet);
        }
      return kept.loops;
    };
  }

  /*
   * Apply a linear impulse at a point of a body through its whole articulation:
   * the impulse form of the articulated-body algorithm (Featherstone 2008,
   * section 7.5; Mirtich 1996, "Impulse-based dynamic simulation of rigid body
   * systems", chapter 4) gives every body of the body's tree the velocity
   * change that keeps each attachment's anchors together and moves each joint
   * only along its free axes, so a blow on the chest moves the body it is
   * attached to at once, as the joints' impulses carry it, where an impulse on
   * the chest alone sets it moving away from its limbs and leaves the joints'
   * position pass to drag them after it. A body no joint attaches is its own
   * tree, and the change is the rigid body's own.
   * Parameter joints: The world's joints, in creation order.
   * Returns: The blow of a struck body, the world point it acts at, metres, and
   * its world linear impulse, newton seconds. It throws when the struck body's
   * tree has a singular inertia.
   */
  export function prepareImpulse(
    joints: readonly AutoMovieEngineXpbdJoint[],
  ): (
    body: AutoMovieEngineXpbdBody,
    point: IAutoMovieVector3,
    impulse: IAutoMovieVector3,
  ) => void {
    // An instant's impulse: no motor's damping acts over it.
    const factor: ReturnType<
      typeof solveXpbdArticulationResponse.prepareFactor
    > = solveXpbdArticulationResponse.prepareFactor(0);
    return (body, point, impulse) => {
      if (!body.dynamic) return;
      const kept: IForest = forest(joints);
      const tree: AutoMovieEngineXpbdArticulation.ITree = build(
        AutoMovieEngineXpbdArticulation.root(
          kept.byHandle[body.handle] ?? { body, children: [] },
        ),
      );
      const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
        factor(tree);
      if (factored === null)
        throw new Error("A struck articulation has a singular inertia");
      apply(
        tree,
        solveXpbdArticulationResponse.preparePropagate(tree, factored, false)({
          state: tree.places[body.handle]!,
          impulse: AutoMovieEngineXpbdArticulation.spatialImpulse(
            AutoMovieEngineVector3.subtract(point, tree.origin),
            impulse,
          ),
        }),
      );
    };
  }

  /*
   * The world's forest: its bodies' nodes and the joints outside it, the
   * model's connectivity (its parent array, Featherstone 2008, section 4.1.2).
   */
  export interface IForest {
    /*
     * Every jointed body's node.
     */
    nodes: readonly INode[];

    /*
     * The same nodes by their bodies' handles.
     */
    byHandle: readonly (INode | undefined)[];

    /*
     * The joints outside the forest, in creation order.
     */
    loops: readonly AutoMovieEngineXpbdJoint[];
  }

  /*
   * The world's forest: each joint whose child is dynamic, has no parent edge
   * yet and lies in another tree than its parent becomes a tree edge.
   * Parameter joints: The world's joints, in creation order.
   * Returns: The forest's nodes and the joints outside it.
   */
  export function forest(joints: readonly AutoMovieEngineXpbdJoint[]): IForest {
    const nodes: INode[] = [];
    const byHandle: (INode | undefined)[] = [];
    const loops: AutoMovieEngineXpbdJoint[] = [];
    function nodeOf(body: AutoMovieEngineXpbdBody): INode {
      const known: INode | undefined = byHandle[body.handle];
      if (known !== undefined) return known;
      const created: INode = { body, children: [] };
      byHandle[body.handle] = created;
      nodes.push(created);
      return created;
    }
    for (const joint of joints) {
      const child: INode = nodeOf(joint.child);
      const parent: INode = nodeOf(joint.parent);
      if (
        !joint.child.dynamic ||
        child.edge !== undefined ||
        AutoMovieEngineXpbdArticulation.root(child) === AutoMovieEngineXpbdArticulation.root(parent)
      ) {
        loops.push(joint);
        continue;
      }
      child.edge = joint;
      child.parent = parent;
      parent.children.push(child);
    }
    return { nodes, byHandle, loops };
  }

  /*
   * One body of the forest.
   */
  export interface INode {
    /*
     * The world's body.
     */
    body: AutoMovieEngineXpbdBody;

    /*
     * The joint to its parent; absent at a root.
     */
    edge?: AutoMovieEngineXpbdJoint;

    /*
     * Its parent node; absent at a root.
     */
    parent?: INode;

    /*
     * Its child nodes, in joint creation order.
     */
    children: INode[];
  }

  /*
   * A tree's states and edges, depth-first from its root so every edge follows
   * its parent's.
   */
  export function build(
    top: INode,
  ): AutoMovieEngineXpbdArticulation.ITree {
    const origin: IAutoMovieVector3 = top.body.center;
    const tree: AutoMovieEngineXpbdArticulation.ITree = {
      origin,
      free: top.body.dynamic,
      states: [state(top.body, origin)],
      edges: [],
      places: [],
    };
    tree.places[top.body.handle] = 0;
    const stack: IVisit[] = [{ node: top, state: 0 }];
    while (stack.length !== 0) {
      const visit: IVisit = stack.pop()!;
      for (const next of visit.node.children) {
        const child: number = tree.states.length;
        tree.states.push(state(next.body, origin));
        tree.places[next.body.handle] = child;
        tree.edges.push({
          parent: visit.state,
          child,
          joint: next.edge!,
          axes: axes(next.edge!, origin),
        });
        stack.push({ node: next, state: child });
      }
    }
    return tree;
  }

  /*
   * Add a propagation's velocity changes to every dynamic body of its tree.
   */
  function apply(
    tree: AutoMovieEngineXpbdArticulation.ITree,
    response: AutoMovieEngineXpbdArticulation.IResponse,
  ): void {
    tree.states.forEach(
      (state: AutoMovieEngineXpbdArticulation.IState, i: number): void => {
        const body: AutoMovieEngineXpbdBody = state.body;
        if (!body.dynamic) return;
        const change: number[] = response.change[i]!;
        body.angularVelocity = AutoMovieEngineVector3.add(
          body.angularVelocity,
          {
            x: change[0]!,
            y: change[1]!,
            z: change[2]!,
          },
        );
        body.velocity = AutoMovieEngineVector3.add(
          body.velocity,
          solveXpbdArticulationResponse.pointChange(
            change,
            AutoMovieEngineVector3.subtract(body.center, tree.origin),
          ),
        );
      },
    );
  }

  /*
   * A node waiting in the depth-first walk with its state's index.
   */
  interface IVisit {
    node: INode;
    state: number;
  }

  /*
   * Solve one tree's motors, from its root.
   */
  function prepareSolveTree(
    h: number,
  ): (
    top: INode,
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
    task: AutoMovieEngineXpbdWorld.IRootTask | undefined,
    warm: AutoMovieEngineXpbdSupportRows.IWarm | undefined,
  ) => void {
    const factor: ReturnType<
      typeof solveXpbdArticulationResponse.prepareFactor
    > = solveXpbdArticulationResponse.prepareFactor(h);
    const solve: ReturnType<typeof solveXpbdArticulationContacts.prepareSolve> =
      solveXpbdArticulationContacts.prepareSolve(h);
    const clamp: ReturnType<typeof prepareClamp> = prepareClamp(h);
    const lock: ReturnType<typeof prepareLock> = prepareLock(h);
    return (top, contacts, task, warm) => {
      const tree: AutoMovieEngineXpbdArticulation.ITree = build(top);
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
          solveXpbdArticulationResponse.preparePropagate(tree, factored, true)(),
          contacts,
          task,
          warm,
        );
      } while (
        clamp(tree, factored, held.response) ||
        lock(tree, held.response)
      );
      AutoMovieEngineXpbdArticulation.commit(held);
      apply(tree, held.response);
    };
  }

  /*
   * A body's state with its own spatial inertia about the origin.
   */
  function state(
    body: AutoMovieEngineXpbdBody,
    origin: IAutoMovieVector3,
  ): AutoMovieEngineXpbdArticulation.IState {
    return {
      body,
      own: solveXpbdArticulationResponse.spatialInertia(body, origin),
    };
  }

  /*
   * An edge's free axes: columns, motors and present relative velocities.
   */
  function axes(
    joint: AutoMovieEngineXpbdJoint,
    origin: IAutoMovieVector3,
  ): AutoMovieEngineXpbdArticulation.IAxis[] {
    const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      joint.parent.orientation,
      joint.parentFrame().rotation,
    );
    const anchor: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(
        joint.child.center,
        AutoMovieEngineQuaternion.rotateVector(
          joint.child.orientation,
          AutoMovieEngineVector3.subtract(
            joint.childFrame().position,
            joint.child.centerOfMass,
          ),
        ),
      ),
      origin,
    );
    const relative: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      joint.child.angularVelocity,
      joint.parent.angularVelocity,
    );
    // A sequential chart moves each axis with the rotations composed before
    // it, so the motion subspace is the chart's axes at the joint's present
    // configuration (`AutoMovieEnginePhysicalJointChart.directions`).
    const order: readonly IAutoMoviePhysicalJointAxis["axis"][] | undefined =
      joint.joint.order;
    const chart: IAutoMovieVector3[] | undefined =
      order === undefined
        ? undefined
        : AutoMovieEnginePhysicalJointChart.directions(
            order,
            AutoMovieEnginePhysicalJointChart.nearest(
              joint.joint,
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(frame),
                AutoMovieEngineQuaternion.multiply(
                  joint.child.orientation,
                  joint.childFrame().rotation,
                ),
              ),
            ),
          );
    return joint.axes.map(
      (
        fixed: AutoMovieEngineXpbdJoint.IAxis,
        index: number,
      ): AutoMovieEngineXpbdArticulation.IAxis => {
        const e: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          frame,
          chart === undefined ? fixed.unit : chart[fixed.turn!]!,
        );
        const moment: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
          anchor,
          e,
        );
        const motor: AutoMovieEngineXpbdJoint.IMotor | undefined =
          joint.motors[index];
        const axis: AutoMovieEngineXpbdArticulation.IAxis = {
          column: [e.x, e.y, e.z, moment.x, moment.y, moment.z],
          present: AutoMovieEngineVector3.dot(relative, e),
        };
        if (motor !== undefined && motor.damping > 0 && motor.maximumTorque > 0)
          axis.motor = motor;
        return axis;
      },
    );
  }

  /*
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

  /*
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
          const relative: IAutoMovieQuaternion = readXpbdJointRelation(joint);
          edge.axes.forEach(
            (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
              if (axis.locked === true || axis.fixed !== undefined) return;
              const fixed: AutoMovieEngineXpbdJoint.IAxis = joint.axes[k]!;
              const q: number | null = fixed.coordinate(relative);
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
}
