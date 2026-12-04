import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { readXpbdSpatialImpulse } from "../../internal/xpbd-articulation/readXpbdSpatialImpulse";
import { commitXpbdArticulationSupport } from "../../internal/xpbd-articulation/commitXpbdArticulationSupport";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import { solveXpbdArticulationContacts } from "./solveXpbdArticulationContacts";
import { prepareXpbdArticulationFactor } from "../../internal/xpbd-articulation/prepareXpbdArticulationFactor";
import { prepareXpbdArticulationPropagation } from "../../internal/xpbd-articulation/prepareXpbdArticulationPropagation";
import { readXpbdArticulationPointChange } from "../../internal/xpbd-articulation/readXpbdArticulationPointChange";
import { readXpbdSpatialInertia } from "../../internal/xpbd-articulation/readXpbdSpatialInertia";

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
    roots: readonly INode[],
    patches: AutoMovieEngineXpbdWorld.IPatches,
  ) => void {
    const solveTree: ReturnType<typeof prepareSolveTree> = prepareSolveTree(h);
    return (roots, patches) => {
      for (const node of roots) {
        const { body }: INode = node;
        if (body.rootTask !== undefined && body.activeSet === undefined)
          body.activeSet = { first: [], second: [] };
        solveTree(node, patches, body.rootTask, body.activeSet);
      }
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
   * Parameter forestAt: The world's current forest.
   * Returns: The blow of a struck body, the world point it acts at, metres, and
   * its world linear impulse, newton seconds. It throws when the struck body's
   * tree has a singular inertia.
   */
  export function prepareImpulse(
    forestAt: () => IForest,
  ): (
    body: AutoMovieEngineXpbdBody,
    point: IAutoMovieVector3,
    impulse: IAutoMovieVector3,
  ) => void {
    // An instant's impulse: no motor's damping acts over it.
    const factor: ReturnType<
      typeof prepareXpbdArticulationFactor
    > = prepareXpbdArticulationFactor(0);
    return (body, point, impulse) => {
      if (!body.dynamic) return;
      const kept: IForest = forestAt();
      const top: INode | undefined = kept.rootsByHandle[body.handle];
      const tree: AutoMovieEngineXpbdArticulation.ITree =
        top === undefined ? singleton(body) : top.readTree!();
      const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
        factor(tree);
      if (factored === null)
        throw new Error("A struck articulation has a singular inertia");
      apply(
        tree,
        prepareXpbdArticulationPropagation(tree, factored, false)({
          state: tree.places[body.handle]!,
          impulse: readXpbdSpatialImpulse(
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
    roots: readonly INode[];

    /** The root of each jointed body, by its handle. */
    rootsByHandle: readonly (INode | undefined)[];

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
        root(child) === root(parent)
      ) {
        loops.push(joint);
        continue;
      }
      child.edge = joint;
      child.parent = parent;
      parent.children.push(child);
    }
    const roots: INode[] = [];
    const rootsByHandle: (INode | undefined)[] = [];
    for (const node of nodes) {
      if (node.parent !== undefined) continue;
      roots.push(node);
      node.readTree = prepareBuild(node);
      const pending: INode[] = [node];
      while (pending.length > 0) {
        const member: INode = pending.pop()!;
        rootsByHandle[member.body.handle] = node;
        for (const child of member.children) pending.push(child);
      }
    }
    return { nodes, roots, rootsByHandle, loops };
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
    readTree?: () => AutoMovieEngineXpbdArticulation.ITree;
  }

  /*
   * A tree's states and edges, depth-first from its root so every edge follows
   * its parent's.
   */
  export function prepareBuild(
    top: INode,
  ): () => AutoMovieEngineXpbdArticulation.ITree {
    const bodies: AutoMovieEngineXpbdBody[] = [top.body];
    const edges: IPreparedEdge[] = [];
    const places: (number | undefined)[] = [];
    places[top.body.handle] = 0;
    const stack: IVisit[] = [{ node: top, state: 0 }];
    while (stack.length !== 0) {
      const visit: IVisit = stack.pop()!;
      for (const next of visit.node.children) {
        const child: number = bodies.length;
        bodies.push(next.body);
        places[next.body.handle] = child;
        edges.push({
          parent: visit.state,
          child,
          joint: next.edge!,
          readAxes: prepareAxes(next.edge!),
        });
        stack.push({ node: next, state: child });
      }
    }
    return () => {
      const origin: IAutoMovieVector3 = top.body.center;
      const states: AutoMovieEngineXpbdArticulation.IState[] = [
        state(top.body, origin),
      ];
      const current: AutoMovieEngineXpbdArticulation.IEdge[] = [];
      for (const { parent, child, joint, readAxes } of edges) {
        states.push(state(bodies[child]!, origin));
        current.push({ parent, child, joint, axes: readAxes(origin) });
      }
      return { origin, free: top.body.dynamic, states, edges: current, places };
    };
  }

  function singleton(
    body: AutoMovieEngineXpbdBody,
  ): AutoMovieEngineXpbdArticulation.ITree {
    const origin: IAutoMovieVector3 = body.center;
    const places: (number | undefined)[] = [];
    places[body.handle] = 0;
    return {
      origin,
      free: body.dynamic,
      states: [state(body, origin)],
      edges: [],
      places,
    };
  }

  function root(node: INode): INode {
    let top: INode = node;
    while (top.parent !== undefined) top = top.parent;
    return top;
  }

  interface IPreparedEdge {
    parent: number;
    child: number;
    joint: AutoMovieEngineXpbdJoint;
    readAxes: (origin: IAutoMovieVector3) => AutoMovieEngineXpbdArticulation.IAxis[];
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
          readXpbdArticulationPointChange(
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
    patches: AutoMovieEngineXpbdWorld.IPatches,
    task: AutoMovieEngineXpbdWorld.IRootTask | undefined,
    warm: AutoMovieEngineXpbdSupportRows.IWarm | undefined,
  ) => void {
    const factor: ReturnType<
      typeof prepareXpbdArticulationFactor
    > = prepareXpbdArticulationFactor(h);
    const solve: ReturnType<typeof solveXpbdArticulationContacts.prepareSolve> =
      solveXpbdArticulationContacts.prepareSolve(h);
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
      own: readXpbdSpatialInertia(body, origin),
    };
  }

  /*
   * An edge's free axes: columns, motors and present relative velocities.
   */
  function prepareAxes(
    joint: AutoMovieEngineXpbdJoint,
  ): (origin: IAutoMovieVector3) => AutoMovieEngineXpbdArticulation.IAxis[] {
    const parentFrame = joint.parentFrame();
    const childFrame = joint.childFrame();
    return (origin) => {
      const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        joint.parent.orientation,
        parentFrame.rotation,
      );
      const anchor: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          joint.child.center,
          AutoMovieEngineQuaternion.rotateVector(
            joint.child.orientation,
            AutoMovieEngineVector3.subtract(
              childFrame.position,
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
      const { chart } = joint;
      const directions: IAutoMovieVector3[] | undefined =
      chart === undefined
        ? undefined
        : chart.directions(
            chart.nearest(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(frame),
                AutoMovieEngineQuaternion.multiply(
                  joint.child.orientation,
                  childFrame.rotation,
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
          directions === undefined ? fixed.unit : directions[fixed.turn!]!,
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
    };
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
}
