import type {
  IAutoMovieEntry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdSupportRows } from "./AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import {
  readXpbdArticulationContactResponse,
} from "./internal/readXpbdArticulationContactResponse";
import { solveXpbdArticulation } from "./internal/solveXpbdArticulation";
import {
  solveXpbdArticulationContacts,
} from "./internal/solveXpbdArticulationContacts";
import {
  solveXpbdArticulationResponse,
} from "./internal/solveXpbdArticulationResponse";
import {
  solveXpbdArticulationTask,
} from "./internal/solveXpbdArticulationTask";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/**
 * One articulation's impulse response by the articulated-body algorithm
 * (Featherstone 2008, "Rigid Body Dynamics Algorithms", chapter 7), in
 * world-aligned spatial coordinates (angular, linear) about the tree's origin.
 *
 * `factor` runs the inward sweep's matrix part once: each edge's `U = I^A S`,
 * its joint-space term `D = S^T I^A S + diag(h c)` with every free motor's
 * backward-Euler damping, `D^-1 U^T`, and the articulated inertias `I^A = I - U
 * D^-1 U^T` gathered into each parent. `propagate` then answers one right-hand
 * side in one inward and one outward sweep: the joint impulses `b` (the motors'
 * `h c (s - qd)`, or a held motor's cap) when `drive` is set, and an external
 * spatial impulse on one body, giving every body's velocity change and every
 * axis's relative angular velocity change. Because the factor does not depend
 * on the right-hand side, a test impulse costs only the two vector sweeps
 * (Mirtich 1996, "Impulse-based Dynamic Simulation of Rigid Body Systems",
 * chapter 6).
 */
export namespace AutoMovieEngineXpbdArticulation {
  /**
   * One articulation: its bodies (the root first), its edges (each after its
   * parent's) and its spatial origin.
   */
  export interface ITree {
    /** The root body's centre, metres. */
    origin: IAutoMovieVector3;

    /** Whether the root is dynamic; a kinematic root is the fixed base. */
    free: boolean;

    /** The tree's bodies, the root first. */
    states: IState[];

    /** The tree's joints, each after its parent's. */
    edges: IEdge[];
  }

  /** One body of a tree. */
  export interface IState {
    /** The world's body. */
    body: AutoMovieEngineXpbdBody;

    /** Its own spatial inertia about the origin, row-major 6x6. */
    own: number[];
  }

  /** One joint of a tree. */
  export interface IEdge {
    /** The parent's index in the tree's states. */
    parent: number;

    /** The child's index in the tree's states. */
    child: number;

    /** The joint's free axes, in the profile's order. */
    axes: IAxis[];
  }

  /** One free axis of an edge. */
  export interface IAxis {
    /** Spatial motion column: unit rotation about the anchor. */
    column: number[];

    /** The axis's active motor; absent when none drives it. */
    motor?: AutoMovieEngineXpbdJoint.IMotor;

    /** Present relative angular velocity about the axis, radians per second. */
    present: number;

    /** The impulse once its cap holds the motor; absent while free. */
    fixed?: number;

    /**
     * Whether the axis is held at its limit: its relative rate after the pass
     * is zero, a prescribed motion of the joint rather than a free axis of `S`
     * (Featherstone 2008, section 7.3, prescribed joint motion). Distinct from
     * `fixed`, which holds a motor's impulse at its cap.
     */
    locked?: boolean;
  }

  /** The matrix part of the inward sweep. */
  export interface IFactor {
    /** Each edge's factor, in the tree's edge order. */
    edges: IEdgeFactor[];

    /** The root's articulated inertia solve; absent for a kinematic root. */
    root?: Solve;
  }

  /** One edge's factor. */
  export interface IEdgeFactor {
    /** `U = I^A S` per free axis; zero for a locked one. */
    u: number[][];

    /**
     * `I^A s` per locked axis, the child's articulated momentum per unit of its
     * prescribed rate; zero for a free one.
     */
    held: number[][];

    /** Rows of `D^-1 U^T` per axis. */
    gain: number[][];

    /** Applies `D^-1`. */
    solve: Solve;

    /** Each axis's implicit damping term `h c`; zero without a free motor. */
    damping: number[];

    /**
     * Each axis's joint impulse `b`: `h c (s - qd)` for a free motor, the cap
     * for a held one, else zero.
     */
    impulse: number[];
  }

  /** A linear solve with one factored matrix. */
  export type Solve = (right: readonly number[]) => number[];

  /** An external spatial impulse on one body of a tree. */
  export interface IExternal {
    /** The body's index in the tree's states. */
    state: number;

    /** Spatial impulse about the origin (moment, force). */
    impulse: number[];
  }

  /**
   * A joint impulse on one free axis of one edge, acting between the edge's
   * parent and child.
   */
  export interface IJointImpulse {
    /** The edge's index in the tree's edges. */
    edge: number;

    /** The axis's index in the edge's axes. */
    axis: number;

    /** The impulse, newton metre seconds. */
    impulse: number;
  }

  /** The velocity changes of one propagation. */
  export interface IResponse {
    /** Each body's spatial velocity change. */
    change: number[][];

    /** Each edge's axes' relative angular velocity changes. */
    rates: number[][];
  }

  /** Every jointed body's node and the joints outside the articulated forest. */
  export interface IForest {
    /** Every jointed body's node. */
    nodes: readonly IAutoMovieEntry<AutoMovieEngineXpbdBody, INode>[];
    /** The joints outside the forest, in creation order. */
    loops: readonly AutoMovieEngineXpbdJoint[];
  }

  /** One body's position in the articulated forest. */
  export interface INode {
    /** The world's body. */
    body: AutoMovieEngineXpbdBody;
    /** The joint to its parent; absent at a root. */
    edge?: AutoMovieEngineXpbdJoint;
    /** Its parent node; absent at a root. */
    parent?: INode;
    /** Its child nodes, in joint creation order. */
    children: INode[];
  }

  /** Inputs for the support impulse room left by contact passes. */
  export interface IRoomInput {
    /** The support force bound, newtons. */
    force: number;
    /** The substep, seconds. */
    h: number;
    /** The impulse already given by contact passes, newton seconds. */
    given: number;
  }

  /**
   * One actuated axis between a pressed support and the root: a joint-impulse
   * unknown.
   */
  export interface IActuator {
    /**
     * The edge's index in the tree's edges.
     */
    edge: number;

    /**
     * The axis's index in the edge's axes.
     */
    axis: number;

    /**
     * Its motor's cap toward the axis's positive direction over the substep,
     * newton metre seconds.
     */
    cap: number;

    /**
     * Its motor's cap toward the axis's negative direction over the substep,
     * newton metre seconds.
     */
    reverse: number;
  }

  /**
   * A support solve: the combined response and the impulses to record on the
   * contacts once it is final.
   */
  export interface IHeld {
    /**
     * The motors' response with the supports' impulses added.
     */
    response: AutoMovieEngineXpbdArticulation.IResponse;

    /**
     * The supports' impulses to record on their contacts.
     */
    records: IRecord[];
  }

  /**
   * One support impulse to record.
   */
  export interface IRecord {
    /**
     * The contact recorded on.
     */
    contact: AutoMovieEngineXpbdWorld.IContact;

    /**
     * Whether the impulse is a normal row's; a patch's tangential magnitude
     * otherwise.
     */
    normal: boolean;

    /**
     * The impulse, newton seconds.
     */
    impulse: number;
  }

  /**
   * One contact row: a unit force along a direction at a point of one tree
   * body.
   */
  export interface IRow {
    /**
     * The body's index in the tree's states.
     */
    state: number;

    /**
     * The point relative to the tree's origin, metres.
     */
    point: IAutoMovieVector3;

    /**
     * Unit world direction of the force on the tree body.
     */
    direction: IAutoMovieVector3;

    /**
     * The least impulse of a normal row, newton seconds; absent for a
     * tangential or torsional row.
     */
    lower?: number;

    /**
     * Whether the row is a unit moment about the direction, a patch's torsional
     * friction, rather than a force at the point.
     */
    moment?: boolean;

    /**
     * The present velocity along the direction relative to the other side,
     * metres per second.
     */
    velocity: number;

    /**
     * The contact the row records on: its point for a normal row, its patch's
     * first otherwise.
     */
    contact: AutoMovieEngineXpbdWorld.IContact;
  }

  /**
   * One taking-part patch's rows and friction.
   */
  export interface IPatch {
    /**
     * The patch's Coulomb coefficient.
     */
    friction: number;

    /**
     * The normal impulse the contact passes gave the patch this substep, `sum
     * (lambda_n / h + velocity impulse)`, the part of the normal its whole
     * friction is bounded by that the rows do not add, newton seconds.
     */
    normal: number;

    /**
     * The friction the contact passes already gave the tree body, on the two
     * tangential rows' directions, newton seconds.
     */
    prior: ISlip;

    /**
     * Its normal rows' indices.
     */
    normals: number[];

    /**
     * Its two tangential rows' indices.
     */
    tangents: number[];

    /**
     * Its torsional row's index, when the set carries one.
     */
    torsion?: number;
  }

  /**
   * The rows and patches of one tree.
   */
  export interface ISet {
    /**
     * Every row.
     */
    rows: IRow[];

    /**
     * Every patch.
     */
    patches: IPatch[];
  }

  /**
   * A pair of values on a patch's two tangential rows: a sliding direction or a
   * friction impulse.
   */
  export interface ISlip {
    /**
     * Along the first tangential row.
     */
    first: number;

    /**
     * Along the second tangential row.
     */
    second: number;
  }

  /**
   * Factor a tree's inward sweep.
   *
   * @param tree The tree.
   * @param h The substep, seconds.
   * @returns The factor, or null when a joint or root inertia is singular.
   */
  export function factor(tree: ITree, h: number): IFactor | null {
    return solveXpbdArticulationResponse.factor(tree, h);
  }

  /**
   * One right-hand side through a factored tree.
   *
   * @param tree The tree.
   * @param factored Its factor.
   * @param drive Whether the motors' joint impulses act.
   * @param external An external impulse on one body, if any.
   * @param joint A further joint impulse on one axis, if any.
   * @returns Every body's and axis's velocity change.
   */
  export function propagate(
    tree: ITree,
    factored: IFactor,
    drive: boolean,
    external?: IExternal,
    joint?: IJointImpulse,
  ): IResponse {
    return solveXpbdArticulationResponse.propagate(tree, factored, drive, external, joint);
  }

  /**
   * A body's spatial inertia about `origin` in world axes, row-major 6x6 over
   * (angular, linear): `[[I_c + m [c]x [c]x^T, m [c]x], [m [c]x^T, m E]]` with
   * `c` its centre relative to `origin` (Featherstone 2008, eq. 2.63); zero for
   * a kinematic body.
   *
   * @param body The body.
   * @param origin The tree's origin, metres.
   * @returns 36 numbers, row-major.
   */
  export function spatialInertia(
    body: AutoMovieEngineXpbdBody,
    origin: IAutoMovieVector3,
  ): number[] {
    return solveXpbdArticulationResponse.spatialInertia(body, origin);
  }

  /**
   * The spatial impulse about the origin of a linear impulse at a point: `(r x
   * f, f)`.
   *
   * @param point The point relative to the origin, metres.
   * @param force The linear impulse, newton seconds.
   * @returns Six numbers (moment, force).
   */
  export function spatialImpulse(
    point: IAutoMovieVector3,
    force: IAutoMovieVector3,
  ): number[] {
    const moment: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      point,
      force,
    );
    return [moment.x, moment.y, moment.z, force.x, force.y, force.z];
  }

  /**
   * The velocity change of a point under a body's spatial velocity change:
   * `dv_O + dw x r`.
   *
   * @param change The body's spatial velocity change.
   * @param point The point relative to the origin, metres.
   * @returns Metres per second.
   */
  export function pointChange(
    change: readonly number[],
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return solveXpbdArticulationResponse.pointChange(change, point);
  }

  /**
   * The normal impulse a bounded support group's rows may still add over a
   * substep, newton seconds: its force bound over the substep less what the
   * contact passes already gave its patches, and never less than nothing. The
   * bound ramps the force the controller asks of a contact (Herzog et al. 2016,
   * Section 5.3); what the floor's contact gave, as a landing foot's impact, is
   * the floor's, and the controller cannot take it back through the other
   * supports (unilateral contact).
   *
   * @param input The bound, newtons; the substep, seconds; and the impulse the
   *   contact passes gave the group, newton seconds.
   * @returns The impulse left, newton seconds.
   */
  export function room(
    input: AutoMovieEngineXpbdArticulation.IRoomInput,
  ): number {
    return Math.max(0, Math.max(0, input.force) * input.h - input.given);
  }

  /**
   * One support row's unit impulse in IHMC's whole-body objective
   * (`AutoMovieEngineXpbdWorld.IObjective`): its force, its moment about the
   * vertical through the centre of mass when the yaw rate is commanded (develop
   * `LinearMomentumRateControlModule` l.421), and, when its body's contacts
   * count (`WrenchMatrixCalculator.getNextCenterOfPressureInput` l.269-281),
   * its moment about the desired centre of pressure, the two horizontal rows
   * `CoPObjectiveCalculator.computeTask` builds from the wrench in the plane
   * frame (l.24-46: `x_cop J_fz + J_ty` and `y_cop J_fz - J_tx`, the moment
   * about the point on the plane). A torsional row's unit impulse is a moment.
   *
   * @param row The support row.
   * @param point Its point, world metres.
   * @param body The tree body it acts on.
   * @param objective The objective.
   * @returns Its column, the force, the yaw moment if any, then the centre of
   *   pressure's two moments if any.
   */
  export function objectiveRow(
    row: Pick<IRow, "direction" | "moment">,
    point: IAutoMovieVector3,
    body: AutoMovieEngineXpbdBody,
    objective: AutoMovieEngineXpbdWorld.IObjective,
  ): number[] {
    return readXpbdArticulationContactResponse.objectiveRow(row, point, body, objective);
  }

  /**
   * The motors' response with the tree held at its pressed supports.
   *
   * @param tree The tree.
   * @param factored Its factor for this substep.
   * @param base The motors' response as if the tree floated.
   * @param contacts The step's contacts.
   * @param h The substep, seconds.
   * @param task The root's momentum task, when the supports should meet one.
   * @param warm The tree's active sets from the previous substep, for the
   *   task's cascade.
   * @returns The combined response with the impulses to record; `base` itself,
   *   recording nothing, when no support takes part or the rows are singular.
   */
  export function solve(
    tree: ITree,
    factored: IFactor,
    base: IResponse,
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
    h: number,
    task?: AutoMovieEngineXpbdWorld.IRootTask,
    warm?: AutoMovieEngineXpbdSupportRows.IWarm,
  ): IHeld {
    return solveXpbdArticulationContacts.solve(tree, factored, base, contacts, h, task, warm);
  }

  /**
   * The base response plus each unknown's response times its impulse, and the
   * support rows' records.
   */
  export function combine(
    base: IResponse,
    responses: readonly IResponse[],
    x: readonly number[],
    set: ISet,
  ): IHeld {
    return readXpbdArticulationContactResponse.combine(base, responses, x, set);
  }

  /**
   * Record the supports' impulses on their contacts, so the step's receipts
   * carry the momentum they gave: a normal row's impulse joins its point's
   * velocity impulse, a patch's tangential impulse joins its dynamic friction
   * impulse.
   *
   * @param held The solve to record.
   */
  export function commit(held: AutoMovieEngineXpbdArticulation.IHeld): void {
    /*
     * Record the supports' impulses on their contacts, so the step's receipts
     * carry the momentum they gave: a normal row's impulse joins its point's
     * velocity impulse, a patch's tangential impulse joins its dynamic friction
     * impulse.
     * Parameter held: The solve to record.
     */
    for (const record of held.records)
      if (record.normal) record.contact.velocityImpulse += record.impulse;
      else record.contact.tangentImpulse += record.impulse;
  }

  /**
   * The supports and the motors solved with the root's task, the whole-body
   * contact-wrench quadratic program of humanoid control (Herzog, Rotella,
   * Mason, Grimminger, Schaal and Righetti 2016, "Momentum control with
   * hierarchical inverse dynamics on a torque-controlled humanoid", eqs. 1 to
   * 4; Wensing and Orin 2013, "Generation of dynamic humanoid behaviors through
   * task-space control with conic optimization"), restricted to the root task
   * and solved in factored form: the operational-space responses come from unit
   * test impulses through the articulated-body factor, as Lilly and Orin's
   * direct use of the articulated-body algorithm and Mirtich 1996 compute them
   * (Wensing, Featherstone and Orin 2012 survey the family), not from the
   * joint-space mass matrix.
   *
   * The unknowns are the support rows' impulses and one joint impulse per
   * actuated axis between a pressed support, or a stance body the task names,
   * and the root, each within its motor's cap on either direction. The support
   * chains' own motor impulses leave the base response; what their PDs ask
   * becomes motion instead, each axis's rate after the substep at its servo's
   * speed, with the root's spin at the task's when it asks one. A bounded
   * group's patches give at most its force over the substep. The cascade first
   * brings the ground reaction, the contact passes' impulses plus the rows', as
   * near the task's wrench over the substep as the contacts, cones, caps and
   * bounds allow, then brings the motion as near its targets as it can without
   * giving any of that up (`solveXpbdSupportCascade`).
   *
   * @returns The response with the impulses to record, or null when the cascade
   *   has no feasible point.
   */
  export function solveTask(
    tree: ITree,
    factored: IFactor,
    base: IResponse,
    set: ISet,
    h: number,
    task: AutoMovieEngineXpbdWorld.IRootTask,
    warm: AutoMovieEngineXpbdSupportRows.IWarm,
  ): IHeld | null {
    return solveXpbdArticulationTask.solveTask(tree, factored, base, set, h, task, warm, propagate);
  }
  /**
   * Solve every motor-driven tree's motors at once and return the joints
   * outside the forest (closing a loop or with a kinematic child), which the
   * caller solves pair by pair.
   *
   * @param joints The world's joints, in creation order.
   * @param h The substep, seconds.
   * @param contacts The step's contacts, for the trees' supports.
   * @param tasks The root tasks the trees' supports should meet, by root body.
   * @param warm Each tree's warm start for its supports' cascade, by root body;
   *   a tree's entry is created on its first task.
   * @returns The joints outside the forest, in creation order.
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
    return solveXpbdArticulation.motors(joints, h, contacts, tasks, warm);
  }

  /**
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
   *
   * @param joints The world's joints, in creation order.
   * @param body The struck body.
   * @param point The world point the impulse acts at, metres.
   * @param impulse The world linear impulse, newton seconds.
   * @throws {Error} When the struck body's tree has a singular inertia.
   */
  export function impulse(
    joints: readonly AutoMovieEngineXpbdJoint[],
    body: AutoMovieEngineXpbdBody,
    point: IAutoMovieVector3,
    impulse: IAutoMovieVector3,
  ): void {
    solveXpbdArticulation.impulse(joints, body, point, impulse);
  }

  /**
   * The world's forest: each joint whose child is dynamic, has no parent edge
   * yet and lies in another tree than its parent becomes a tree edge.
   *
   * @param joints The world's joints, in creation order.
   * @returns The forest's nodes and the joints outside it.
   */
  export function forest(joints: readonly AutoMovieEngineXpbdJoint[]): IForest {
    return solveXpbdArticulation.forest(joints);
  }

  /** The node's root. */
  export function root(node: solveXpbdArticulation.INode): solveXpbdArticulation.INode {
    /*
     * The node's root.
     */
    let top: solveXpbdArticulation.INode = node;
    while (top.parent !== undefined) top = top.parent;
    return top;
  }

  /**
   * A tree's states and edges, depth-first from its root so every edge follows
   * its parent's.
   */
  export function build(
    top: INode,
    joints?: AutoMovieEngineXpbdJoint[],
  ): ITree {
    return solveXpbdArticulation.build(top, joints);
  }
}
