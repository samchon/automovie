import type {
  IAutoMovieEntry,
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
import { reachesXpbdJointBound } from "./reachesXpbdJointBound";
import { readXpbdJointCoordinate } from "./readXpbdJointCoordinate";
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
   * Parameter joints: The world's joints, in creation order.
   * Parameter h: The substep, seconds.
   * Parameter contacts: The step's contacts, for the trees' supports.
   * Parameter tasks: The root tasks the trees' supports should meet, by root body.
   * Parameter warm: Each tree's warm start for its supports' cascade, by root body;
   * a tree's entry is created on its first task.
   * Returns: The joints outside the forest, in creation order.
   */
  export function motors(
    joints: readonly AutoMovieEngineXpbdJoint[],
    h: number,
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
    tasks: readonly IAutoMovieEntry<
      AutoMovieEngineXpbdBody,
      AutoMovieEngineXpbdWorld.IRootTask
    >[],
    warm: IAutoMovieEntry<
      AutoMovieEngineXpbdBody,
      AutoMovieEngineXpbdSupportRows.IWarm
    >[],
  ): readonly AutoMovieEngineXpbdJoint[] {
    const kept: IForest = forest(joints);
    for (const { value: node } of kept.nodes)
      if (node.parent === undefined) {
        const task: AutoMovieEngineXpbdWorld.IRootTask | undefined = tasks.find(
          (entry) => entry.key === node.body,
        )?.value;
        let start: AutoMovieEngineXpbdSupportRows.IWarm | undefined = warm.find(
          (entry) => entry.key === node.body,
        )?.value;
        if (task !== undefined && start === undefined) {
          start = { first: [], second: [] };
          warm.push({ key: node.body, value: start });
        }
        solveTree(node, h, contacts, task, start);
      }
    return kept.loops;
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
   * Parameter body: The struck body.
   * Parameter point: The world point the impulse acts at, metres.
   * Parameter impulse: The world linear impulse, newton seconds.
   * When the struck body's tree has a singular inertia.
   */
  export function impulse(
    joints: readonly AutoMovieEngineXpbdJoint[],
    body: AutoMovieEngineXpbdBody,
    point: IAutoMovieVector3,
    impulse: IAutoMovieVector3,
  ): void {
    if (!body.dynamic) return;
    const kept: IForest = forest(joints);
    const tree: AutoMovieEngineXpbdArticulation.ITree = build(
      AutoMovieEngineXpbdArticulation.root(kept.nodes.find((entry) => entry.key === body)?.value ?? { body, children: [] }),
    );
    // An instant's impulse: no motor's damping acts over it.
    const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
      solveXpbdArticulationResponse.factor(tree, 0);
    if (factored === null)
      throw new Error("A struck articulation has a singular inertia");
    apply(
      tree,
      solveXpbdArticulationResponse.propagate(tree, factored, false, {
        state: tree.states.findIndex(
          (state: AutoMovieEngineXpbdArticulation.IState): boolean =>
            state.body === body,
        ),
        impulse: AutoMovieEngineXpbdArticulation.spatialImpulse(
          AutoMovieEngineVector3.subtract(point, tree.origin),
          impulse,
        ),
      }),
    );
  }

  /*
   * The world's forest: its bodies' nodes and the joints outside it, the
   * model's connectivity (its parent array, Featherstone 2008, section 4.1.2).
   */
  export interface IForest {
    /*
     * Every jointed body's node.
     */
    nodes: readonly IAutoMovieEntry<AutoMovieEngineXpbdBody, INode>[];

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
    const nodes: IAutoMovieEntry<AutoMovieEngineXpbdBody, INode>[] = [];
    const loops: AutoMovieEngineXpbdJoint[] = [];
    for (const joint of joints) {
      const child: INode = nodeOf(nodes, joint.child);
      const parent: INode = nodeOf(nodes, joint.parent);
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
    return { nodes, loops };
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
    joints?: AutoMovieEngineXpbdJoint[],
  ): AutoMovieEngineXpbdArticulation.ITree {
    const origin: IAutoMovieVector3 = top.body.center;
    const tree: AutoMovieEngineXpbdArticulation.ITree = {
      origin,
      free: top.body.dynamic,
      states: [state(top.body, origin)],
      edges: [],
    };
    const stack: IVisit[] = [{ node: top, state: 0 }];
    while (stack.length !== 0) {
      const visit: IVisit = stack.pop()!;
      for (const next of visit.node.children) {
        const child: number = tree.states.length;
        tree.states.push(state(next.body, origin));
        tree.edges.push({
          parent: visit.state,
          child,
          axes: axes(next.edge!, origin),
        });
        joints?.push(next.edge!);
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
   * The node of a body, created on first use.
   */
  function nodeOf(
    nodes: IAutoMovieEntry<AutoMovieEngineXpbdBody, INode>[],
    body: AutoMovieEngineXpbdBody,
  ): INode {
    let found: INode | undefined = nodes.find(
      (entry) => entry.key === body,
    )?.value;
    if (found === undefined) {
      found = { body, children: [] };
      nodes.push({ key: body, value: found });
    }
    return found;
  }

  /*
   * Solve one tree's motors, from its root.
   */
  function solveTree(
    top: INode,
    h: number,
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
    task: AutoMovieEngineXpbdWorld.IRootTask | undefined,
    warm: AutoMovieEngineXpbdSupportRows.IWarm | undefined,
  ): void {
    const joints: AutoMovieEngineXpbdJoint[] = [];
    const tree: AutoMovieEngineXpbdArticulation.ITree = build(top, joints);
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
      factored = solveXpbdArticulationResponse.factor(tree, h);
      if (factored === null) return;
      held = solveXpbdArticulationContacts.solve(
        tree,
        factored,
        solveXpbdArticulationResponse.propagate(tree, factored, true),
        contacts,
        h,
        task,
        warm,
      );
    } while (
      clamp(tree, factored, held.response, h) ||
      lock(tree, joints, held.response, h)
    );
    AutoMovieEngineXpbdArticulation.commit(held);
    apply(tree, held.response);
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
    return joint.joint.axes.map(
      (
        declared: IAutoMoviePhysicalJointAxis,
      ): AutoMovieEngineXpbdArticulation.IAxis => {
        const e: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          frame,
          chart === undefined
            ? UNIT[declared.axis]!
            : chart[order!.indexOf(declared.axis)]!,
        );
        const moment: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
          anchor,
          e,
        );
        const motor: AutoMovieEngineXpbdJoint.IMotor | undefined =
          joint.motors.find((entry) => entry.key === declared.axis)?.value;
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
  function clamp(
    tree: AutoMovieEngineXpbdArticulation.ITree,
    factored: AutoMovieEngineXpbdArticulation.IFactor,
    response: AutoMovieEngineXpbdArticulation.IResponse,
    h: number,
  ): boolean {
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
            const cap: number = AutoMovieEngineXpbdJoint.cap(axis.motor, mu, h);
            if (Math.abs(mu) > cap) {
              axis.fixed = Math.sign(mu) * cap;
              clamped = true;
            }
          },
        );
      },
    );
    return clamped;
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
  function lock(
    tree: AutoMovieEngineXpbdArticulation.ITree,
    joints: readonly AutoMovieEngineXpbdJoint[],
    response: AutoMovieEngineXpbdArticulation.IResponse,
    h: number,
  ): boolean {
    let locked: boolean = false;
    tree.edges.forEach(
      (edge: AutoMovieEngineXpbdArticulation.IEdge, e: number): void => {
        const joint: AutoMovieEngineXpbdJoint = joints[e]!;
        const relative: IAutoMovieQuaternion = readXpbdJointRelation(joint);
        edge.axes.forEach(
          (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
            if (axis.locked === true || axis.fixed !== undefined) return;
            const declared: IAutoMoviePhysicalJointAxis = joint.joint.axes[k]!;
            const q: number | null = readXpbdJointCoordinate(
              joint.joint,
              relative,
              declared,
            );
            const rate: number = axis.present + response.rates[e]![k]!;
            if (q !== null && reachesXpbdJointBound(declared, q + rate * h)) {
              axis.locked = true;
              locked = true;
            }
          },
        );
      },
    );
    return locked;
  }

  /*
   * Each joint-frame axis by name.
   */
  const UNIT: Readonly<Record<string, IAutoMovieVector3>> = {
    x: { x: 1, y: 0, z: 0 },
    y: { x: 0, y: 1, z: 0 },
    z: { x: 0, y: 0, z: 1 },
  };
}
