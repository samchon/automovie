import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdCollider } from "./AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdIntegration } from "./AutoMovieEngineXpbdIntegration";
import { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";
import { AutoMovieEngineXpbdSnapshot } from "./AutoMovieEngineXpbdSnapshot";
import { respondXpbdArticulation } from "./internal/respondXpbdArticulation";
import { solveXpbdContactVelocities } from "./internal/solveXpbdContactVelocities";
import { solveXpbdContacts } from "./internal/solveXpbdContacts";
import type { AutoMovieEngineXpbdSupportRows } from "./AutoMovieEngineXpbdSupportRows";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

/**
 * The engine's rigid-body world: extended position-based dynamics in plain
 * TypeScript (Mueller, Macklin, Chentanez, Jeschke and Kim 2020, "Detailed
 * Rigid Body Simulation with Extended Position Based Dynamics", SCA, Algorithm
 * 2; compliance from Macklin, Mueller and Chentanez 2016).
 *
 * One `step` advances one substep `timestep`: dynamic bodies integrate their
 * velocities under gravity and their accumulated wrench (with the gyroscopic
 * term `w x I w`) and predict their poses; kinematic bodies move to the pose
 * set for the step's end; contacts are detected at the predicted poses; one
 * position pass corrects the joints and the contacts; velocities are re-derived
 * from the pose change, `v = dx / h`, `w = 2 vec(dq q^-1) / h`; and one
 * velocity pass applies dynamic friction and restitution before the joints'
 * motors, which act over each articulation. Accuracy comes from substeps, not
 * passes (Macklin, Storey, Lu, Terdiman, Chentanez, Jeschke and Mueller 2019,
 * "Small Steps in Physics Simulation"; Mueller et al. 2020 use one iteration
 * per substep). Every loop runs in creation order over plain float64 state, so
 * a world given the same inputs repeats every bit; `takeSnapshot` copies that
 * state and `restoreSnapshot` rebuilds it in the same order.
 */
export class AutoMovieEngineXpbdWorld {
  /** World gravitational acceleration, metres per second squared. */
  public readonly gravity: IAutoMovieVector3;

  /** Bodies in creation order. */
  public readonly bodies: AutoMovieEngineXpbdBody[] = [];

  /** Colliders in creation order. */
  public readonly colliders: AutoMovieEngineXpbdCollider[] = [];

  /**
   * Joints in creation order. Add them through `createJoint` or `adoptJoint`,
   * which also record the joined pair the contact pass skips.
   */
  public readonly joints: AutoMovieEngineXpbdJoint[] = [];

  /** The substep, seconds. */
  public timestep: number = 1 / 60;

  /** Contact depth left uncorrected, metres. */
  public allowedError: number = 0.001;

  /** Natural frequency of the contact spring, hertz. */
  public contactFrequency: number = 30;

  /*
   * The last step's contacts, sensors included.
   */
  private found: AutoMovieEngineXpbdWorld.IContact[] = [];

  /**
   * The ground-reaction wrench each articulation's root controller asks of its
   * supports this step, keyed by the root body: set by the controllers before
   * `step`, read by the motors' solve and cleared by `step`.
   */
  public readonly rootTasks: Map<
    AutoMovieEngineXpbdBody,
    AutoMovieEngineXpbdWorld.IRootTask
  > = new Map();

  /**
   * Each articulation's active sets from its last support cascade, keyed by the
   * root body: the warm start of the next substep's solve, kept across steps
   * and in snapshots so a restored world continues bit for bit.
   */
  public readonly activeSets: Map<
    AutoMovieEngineXpbdBody,
    AutoMovieEngineXpbdSupportRows.IWarm
  > = new Map();

  /*
   * The next handle.
   */
  private counter: number = 0;

  /*
   * Each jointed body's joined partners, both directions, recorded once when
   * a joint joins the world, so a step looks a pair up without rebuilding a
   * key set every substep.
   */
  private readonly joined: Map<
    AutoMovieEngineXpbdBody,
    Set<AutoMovieEngineXpbdBody>
  > = new Map();

  /**
   * Create an empty world.
   *
   * @param gravity World gravitational acceleration, metres per second squared.
   */
  public constructor(gravity: IAutoMovieVector3) {
    this.gravity = { ...gravity };
  }

  /**
   * Add a body with the next handle, at the end of the creation order. Its mass
   * properties are zero until `setMass`.
   *
   * @param dynamic Whether forces and corrections move it.
   * @param pose Its body frame's world pose, metres.
   * @param gravityScale Multiplier on world gravity; 1 by default.
   * @returns The body, owned by the world.
   */
  public createBody(
    dynamic: boolean,
    pose: IAutoMovieRigidTransform,
    gravityScale: number = 1,
  ): AutoMovieEngineXpbdBody {
    const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
      this.counter++,
      dynamic,
      pose.position,
      pose.rotation,
    );
    body.gravityScale = gravityScale;
    this.bodies.push(body);
    return body;
  }

  /**
   * Add a collider to a body with the next handle, at the end of the creation
   * order.
   *
   * @param body The body, one of this world's.
   * @param shape The shape, its transform in the body frame; held, not copied.
   * @param friction Coulomb friction coefficient.
   * @param restitution Restitution coefficient.
   * @param sensor Whether it only reports overlaps.
   * @returns The collider, owned by the world.
   */
  public createCollider(
    body: AutoMovieEngineXpbdBody,
    shape: IAutoMoviePhysicalShape,
    friction: number,
    restitution: number,
    sensor: boolean,
  ): AutoMovieEngineXpbdCollider {
    const collider: AutoMovieEngineXpbdCollider =
      new AutoMovieEngineXpbdCollider(
        this.counter++,
        body,
        shape,
        friction,
        restitution,
        sensor,
      );
    this.colliders.push(collider);
    return collider;
  }

  /**
   * Join two bodies with the next handle, at the end of the creation order; the
   * joined pair never collides.
   *
   * @param joint The profile's joint; held, not copied.
   * @param parent The parent body, one of this world's.
   * @param child The child body, one of this world's.
   * @returns The joint, owned by the world.
   */
  public createJoint(
    joint: IAutoMoviePhysicalJoint,
    parent: AutoMovieEngineXpbdBody,
    child: AutoMovieEngineXpbdBody,
  ): AutoMovieEngineXpbdJoint {
    const created: AutoMovieEngineXpbdJoint = new AutoMovieEngineXpbdJoint(
      this.counter++,
      parent,
      child,
      joint,
    );
    this.adoptJoint(created);
    return created;
  }

  /**
   * Append a joint already built with its handle, at the end of the creation
   * order, as a snapshot restore rebuilds one; the joined pair never collides.
   *
   * @param joint The joint, its bodies this world's; held, not copied.
   */
  public adoptJoint(joint: AutoMovieEngineXpbdJoint): void {
    this.joints.push(joint);
    link(this.joined, joint.parent, joint.child);
    link(this.joined, joint.child, joint.parent);
  }

  /**
   * Advance one substep of `timestep` seconds: integrate every body and freeze
   * each dynamic body's inverse inertia, detect contacts at the predicted poses
   * among pairs neither joined nor filtered out, run one joint and contact
   * position pass, re-derive the dynamic bodies' velocities, run one contact
   * velocity pass and finally the joint motors over each articulation. The step
   * keeps the contacts it found for the readers until the next step.
   *
   * A step with no dynamic body after the prediction only moves the kinematic
   * bodies to their set poses and finds no contacts: a pair responds only with
   * a dynamic body in it, and every later pass moves only dynamic bodies, so
   * the step skips them.
   *
   * @param filter Whether two colliders may touch; every pair when absent.
   * @param predicted Called once every body stands at its predicted pose and
   *   before contacts are detected there, so a caller may make a kinematic body
   *   dynamic that a predicted pose reaches; such a body must freeze its own
   *   inverse inertia.
   */
  public step(
    filter?: AutoMovieEngineXpbdWorld.Filter,
    predicted?: () => void,
  ): void {
    const h: number = this.timestep;
    for (const body of this.bodies) {
      AutoMovieEngineXpbdIntegration.predict(body, this.gravity, h);
      if (body.dynamic) body.freezeInverseInertia();
    }
    predicted?.();
    if (
      !this.bodies.some(
        (body: AutoMovieEngineXpbdBody): boolean => body.dynamic,
      )
    ) {
      this.found = [];
      this.rootTasks.clear();
      return;
    }
    this.found = AutoMovieEngineXpbdWorld.detect(
      this.colliders,
      (
        a: AutoMovieEngineXpbdCollider,
        b: AutoMovieEngineXpbdCollider,
      ): boolean =>
        this.joined.get(a.body)?.has(b.body) !== true &&
        (filter === undefined || filter(a, b)),
      this.allowedError,
    );
    const dynamic: AutoMovieEngineXpbdBody[] = this.bodies.filter(
      (body: AutoMovieEngineXpbdBody): boolean => body.dynamic,
    );
    AutoMovieEngineXpbdJoint.positions(this.joints, h);
    // The contacts' corrections move each jointed body's whole tree along
    // its joints' free axes (`respondXpbdArticulation`), so a contact
    // no longer pulls a body off its joints after the joints' pass.
    AutoMovieEngineXpbdWorld.positions(
      this.found,
      h,
      this.allowedError,
      this.contactFrequency,
      respondXpbdArticulation(this.joints, this.found),
    );
    for (const body of dynamic) AutoMovieEngineXpbdIntegration.derive(body, h);
    solveXpbdContactVelocities(
      this.found,
      h,
      AutoMovieEngineVector3.length(this.gravity),
    );
    AutoMovieEngineXpbdJoint.motors(
      this.joints,
      h,
      this.found,
      this.rootTasks,
      this.activeSets,
    );
    this.rootTasks.clear();
  }

  /**
   * The last step's touching pairs that responded, one manifold each, as
   * `readXpbdManifolds` reads them.
   *
   * @returns Fresh manifolds, in pair order; their colliders are the world's.
   */
  public manifolds(): AutoMovieEngineXpbdWorld.IManifold[] {
    return AutoMovieEnginePhysics.readXpbdManifolds(this.found, this.timestep);
  }

  /**
   * The last step's overlaps involving a sensor collider.
   *
   * @returns Each overlapping pair, in pair order, as fresh records of the
   *   world's colliders.
   */
  public intersections(): AutoMovieEngineXpbdWorld.IIntersection[] {
    return this.found
      .filter(
        (contact: AutoMovieEngineXpbdWorld.IContact): boolean =>
          contact.a.sensor || contact.b.sensor,
      )
      .map(
        (
          contact: AutoMovieEngineXpbdWorld.IContact,
        ): AutoMovieEngineXpbdWorld.IIntersection => ({
          a: contact.a,
          b: contact.b,
        }),
      );
  }

  /**
   * Copy the world's complete state, the last step's contacts included.
   *
   * @returns Owned bytes: the UTF-8 JSON of every body, collider, joint and
   *   setting in creation order, negative zeros marked so they survive.
   */
  public takeSnapshot(): Uint8Array {
    return new TextEncoder().encode(
      JSON.stringify(
        AutoMovieEngineXpbdSnapshot.write(this),
        AutoMovieEngineXpbdSnapshot.replace,
      ),
    );
  }

  /**
   * Rebuild a world from its snapshot, with the same handles in the same order,
   * the same last-step contacts and the next handle continued.
   *
   * @param bytes A snapshot's bytes, as `takeSnapshot` wrote them.
   * @returns A new world.
   */
  public static restoreSnapshot(bytes: Uint8Array): AutoMovieEngineXpbdWorld {
    const state: AutoMovieEngineXpbdSnapshot.IState = JSON.parse(
      new TextDecoder().decode(bytes),
      AutoMovieEngineXpbdSnapshot.revive,
    );
    const world: AutoMovieEngineXpbdWorld = new AutoMovieEngineXpbdWorld(
      state.gravity,
    );
    AutoMovieEngineXpbdSnapshot.read(state, world);
    return world;
  }

  /**
   * The last step's contacts, sensors included, as the step left them.
   *
   * @returns The world's own records, read-only; a snapshot copies them.
   */
  public lastContacts(): readonly AutoMovieEngineXpbdWorld.IContact[] {
    return this.found;
  }

  /**
   * Adopt a restored step's contacts as the last step's, which the readers then
   * report until the next step.
   *
   * @param contacts The contacts, their colliders this world's; held, not
   *   copied.
   */
  public adoptContacts(contacts: AutoMovieEngineXpbdWorld.IContact[]): void {
    this.found = contacts;
  }

  /**
   * Continue handle numbering after a restore.
   *
   * @param next The next handle to give: one past the largest restored handle.
   */
  public resume(next: number): void {
    this.counter = next;
  }
}

/** Companion types of {@link AutoMovieEngineXpbdWorld}. */
export namespace AutoMovieEngineXpbdWorld {
  /**
   * A unit positional impulse at a point of a body.
   */
  export interface IPointImpulse {
    /**
     * The body.
     */
    body: AutoMovieEngineXpbdBody;

    /**
     * The world point it acts at, metres.
     */
    point: IAutoMovieVector3;

    /**
     * Its unit world direction.
     */
    direction: IAutoMovieVector3;
  }

  /**
   * The articulated response to a set of unit impulses acting together.
   */
  export interface IPointResponse {
    /**
     * The generalised inverse mass of the row: each impulse's direction against
     * its point's displacement under all of them.
     */
    weight: number;

    /**
     * Hold every free axis the response scaled by a multiplier would carry onto
     * or past one of its bounds, and factor its tree again; the response is then
     * stale and is read again.
     * @param scale The multiplier, newton seconds squared.
     * @returns Whether any axis was newly held.
     */
    limit(scale: number): boolean;

    /**
     * Move the trees by the response scaled by a multiplier: the root by its
     * change, every other body by its joint's model at the moved coordinates.
     * @param scale The multiplier, newton seconds squared.
     */
    apply(scale: number): void;
  }
  /**
   * A root task: the wrench an articulation's supports should give its root
   * this step, the floating base's momentum task of whole-body control (Herzog,
   * Rotella, Mason, Grimminger, Schaal and Righetti 2016; Wensing and Orin
   * 2013), produced through the joints and the ground.
   */
  export interface IRootTask {
    /** The point the moment is taken about, world metres. */
    origin: IAutoMovieVector3;

    /** The requested force, newtons. */
    force: IAutoMovieVector3;

    /** The requested moment about the origin, newton metres. */
    torque: IAutoMovieVector3;

    /**
     * Supports the controller is taking out of the stance: each group's largest
     * total normal force from the floor this step, newtons, its contacts still
     * held. A foot ramps its bound to zero before it lifts, so its load leaves
     * it continuously (Herzog et al. 2016, Section 5.3).
     */
    bounds?: readonly AutoMovieEngineXpbdWorld.IBound[];

    /**
     * Tree bodies whose floor contacts the task neither holds nor counts, as a
     * lifted swing foot: the contact passes alone act on them, so the motors
     * move them off the floor.
     */
    released?: ReadonlySet<AutoMovieEngineXpbdBody>;

    /**
     * Tree bodies the task keeps as stance supports whether or not they press
     * the floor this step: the joints from each to the root stay among the
     * task's unknowns with their motion rows, so a planted foot at zero load
     * keeps its leg's posture rather than dropping to its motors' own damping.
     */
    stance?: readonly AutoMovieEngineXpbdBody[];

    /**
     * The root body's world angular velocity the task asks after the step,
     * radians per second: a motion row beside the posture's, so the trunk's
     * servo also acts through whatever joint motion the wrench leaves free.
     * None when absent.
     */
    spin?: IAutoMovieVector3;

    /**
     * The weighted objective the supports' wrench is solved against, IHMC's
     * whole-body controller's, in place of the force and moment rows' unit
     * weights; absent, those rows (`AutoMovieEngineXpbdWorld.IObjective`).
     */
    objective?: AutoMovieEngineXpbdWorld.IObjective;
  }

  /**
   * IHMC's whole-body objective over the contact wrench: the linear momentum
   * rate command with its per-axis weights and its yaw angular momentum rate
   * when selected (develop `LinearMomentumRateControlModule
   * .computeMomentumRateCommand` l.417-424; 201903
   * `QuadrupedMomentumRateOfChangeModule` l.36, l.68, l.119-120), and the
   * centre of pressure command, the ground reaction's moment about the desired
   * centre of pressure at zero over the contacting body's rows, weighted
   * (`WrenchMatrixCalculator.getNextCenterOfPressureInput` l.251-299,
   * `CoPObjectiveCalculator.computeTask` l.15-48). The force rows read the
   * task's force; the moment rows are not asked.
   */
  export interface IObjective {
    /** Each axis's weight on the force's residual, world x, y and z. */
    force: IAutoMovieVector3;

    /**
     * The yaw angular momentum rate command, the ground reaction's moment about
     * the vertical through the centre of mass at zero, and its weight; absent
     * when not selected.
     */
    yaw?: IObjectiveYaw;

    /**
     * The centre of pressure command: the desired centre of pressure on the
     * floor, world metres, its weight on both horizontal rows, and the bodies
     * whose contacts count, all the supports' when absent.
     */
    pressure?: IObjectivePressure;
  }

  /** The pressure object of {@link IObjective}. */
  export interface IObjectivePressure {
    /** The desired centre of pressure on the floor, world metres. */
    point: IAutoMovieVector3;

    /** The command's weight on both horizontal rows. */
    weight: number;

    /** The bodies whose contacts count; all the supports' when absent. */
    bodies?: readonly AutoMovieEngineXpbdBody[];
  }

  /** The yaw object of {@link IObjective}. */
  export interface IObjectiveYaw {
    /** The centre of mass the moment is taken about, world metres. */
    center: IAutoMovieVector3;

    /** The command's weight. */
    weight: number;
  }

  /** One group of a root task's bounded supports. */
  export interface IBound {
    /** The tree bodies whose floor patches share the bound. */
    bodies: readonly AutoMovieEngineXpbdBody[];

    /** Their largest total normal force, newtons, never negative. */
    force: number;
  }

  /** A responding pair of the last step. */
  export interface IManifold {
    /** Index of the pair among the step's touching pairs. */
    pair: number;

    /** The first collider. */
    a: AutoMovieEngineXpbdCollider;

    /** The second collider. */
    b: AutoMovieEngineXpbdCollider;

    /** Unit world normal from the first collider toward the second. */
    normal: IAutoMovieVector3;

    /** Combined Coulomb friction coefficient the pair's contacts used this step. */
    friction: number;

    /** The patch points. */
    points: IManifoldPoint[];
  }

  /** One point of a responding manifold. */
  export interface IManifoldPoint {
    /** World midpoint of the two witnesses, metres. */
    point: IAutoMovieVector3;

    /**
     * Signed distance where the step found the contact, metres; negative
     * pressing.
     */
    separation: number;

    /**
     * Normal impulse the step transferred, newton seconds: the position passes'
     * multiplier over the substep plus the velocity passes' impulse.
     */
    impulse: number;
  }

  /** An overlap involving a sensor collider. */
  export interface IIntersection {
    /** The first collider. */
    a: AutoMovieEngineXpbdCollider;

    /** The second collider. */
    b: AutoMovieEngineXpbdCollider;
  }

  /**
   * One contact of a step: the pair, its normal and witnesses, and its
   * multipliers.
   */
  export interface IContact {
    /**
     * The first collider.
     */
    a: AutoMovieEngineXpbdCollider;

    /**
     * The second collider.
     */
    b: AutoMovieEngineXpbdCollider;

    /**
     * Index of the collider pair among the step's touching pairs; the points of
     * one manifold share it.
     */
    pair: number;

    /**
     * Unit world normal from the first collider toward the second, fixed for
     * the step.
     */
    normal: IAutoMovieVector3;

    /**
     * The first witness in the first body's frame, from its centre, metres.
     */
    localA: IAutoMovieVector3;

    /**
     * The second witness in the second body's frame, from its centre, metres.
     */
    localB: IAutoMovieVector3;

    /**
     * Combined Coulomb friction coefficient.
     */
    friction: number;

    /**
     * Combined restitution coefficient.
     */
    restitution: number;

    /**
     * Normal multiplier accumulated this step, newton seconds squared.
     */
    normalLambda: number;

    /**
     * Tangential multiplier vector accumulated this step, newton seconds
     * squared.
     */
    tangentLambda: IAutoMovieVector3;
    /**
     * Dynamic friction impulse accumulated over this step's velocity passes,
     * newton seconds.
     */
    tangentImpulse: number;

    /**
     * The same dynamic friction as a vector, the impulse the first body
     * received, newton seconds.
     */
    frictionImpulse: IAutoMovieVector3;

    /**
     * The patch's torsional friction radius, metres; every point of one patch carries the same, zero for a patch of
     * one point.
     */
    twistRadius: number;

    /**
     * Torsional multiplier accumulated this step about the normal, the moment
     * on the first body, newton metre seconds squared.
     */
    twistLambda: number;

    /**
     * Dynamic torsional friction impulse accumulated over this step's velocity
     * passes, newton metre seconds.
     */
    twistImpulse: number;

    /**
     * Normal approach speed at detection, metres per second; positive closing.
     */
    approach: number;

    /**
     * Signed distance at the end of the step, metres.
     */
    separation: number;

    /**
     * Signed distance where the step found the contact, before any correction,
     * metres.
     */
    detected: number;

    /**
     * Normal impulse of the velocity passes, newton seconds; positive pushing
     * the pair apart.
     */
    velocityImpulse: number;
  }

  /**
   * Whether two colliders may touch; false excludes the pair from response and
   * overlap reports.
   */
  export type Filter = (
    a: AutoMovieEngineXpbdCollider,
    b: AutoMovieEngineXpbdCollider,
  ) => boolean;

  /**
   * A position pass's articulated response: how a jointed body's correction
   * moves its whole tree along its joints' free axes.
   */
  export interface IArticulationResponder {
    /**
     * Whether a body moves through a prepared tree: dynamic, attached by a joint,
     * and in a tree a contact of the pass touches.
     * @param body The body.
     * @returns Whether its corrections go through its tree.
     */
    has(body: AutoMovieEngineXpbdBody): boolean;

    /**
     * The response of the impulses' trees to the impulses acting together; none
     * when an impulse's body is in no prepared tree or a tree is singular.
     * @param impulses Unit impulses on bodies the responder has.
     * @returns The row's response, or none.
     */
    respond(impulses: readonly IPointImpulse[]): IPointResponse | null;
  }

  /**
   * Find the overlapping pairs at the predicted poses and their manifolds: each
   * responding pair contributes one contact per point of its patch
   * (`physicalShapeContactManifold`, features within `band` of the deepest
   * plane), or its nearest-feature witnesses when the patch is a single
   * crossing; a pair with a sensor contributes one overlap record.
   *
   * @param colliders Every collider, in creation order.
   * @param filter The pair filter.
   * @param band Depth below a support plane still counted as touching, metres.
   * @returns The contacts, in pair order; sensors included, flagged by their
   *   colliders.
   */
  export function detect(
    colliders: readonly AutoMovieEngineXpbdCollider[],
    filter: Filter,
    band: number,
  ): IContact[] {
    return solveXpbdContacts.detect(colliders, filter, band);
  }

  /**
   * One position pass over the contacts.
   *
   * @param contacts The step's contacts; sensors are skipped.
   * @param h The substep, seconds.
   * @param allowed The depth left uncorrected, metres.
   * @param frequency The contact spring's natural frequency, hertz.
   * @param trees The pass's articulated response: a
   *   jointed body's correction moves its whole tree along its joints' free
   *   axes; each body alone when absent.
   */
  export function positions(
    contacts: readonly IContact[],
    h: number,
    allowed: number,
    frequency: number,
    trees?: IArticulationResponder,
  ): void {
    solveXpbdContacts.positions(contacts, h, allowed, frequency, trees);
  }

  /**
   * The responding contacts grouped by collider pair, in pair order; sensors
   * are left out.
   *
   * @param contacts The step's contacts, the points of one pair adjacent.
   * @returns One array per pair; the contacts are the given records.
   */
  export function manifolds(
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
  ): AutoMovieEngineXpbdWorld.IContact[][] {
    /*
     * The responding contacts grouped by collider pair, in pair order; sensors
     * are left out.
     * Parameter contacts: The step's contacts, the points of one pair adjacent.
     * Returns: One array per pair; the contacts are the given records.
     */
    const result: AutoMovieEngineXpbdWorld.IContact[][] = [];
    for (const contact of contacts) {
      if (contact.a.sensor || contact.b.sensor) continue;
      const last: AutoMovieEngineXpbdWorld.IContact[] | undefined =
        result[result.length - 1];
      if (last !== undefined && last[0]!.pair === contact.pair)
        last.push(contact);
      else result.push([contact]);
    }
    return result;
  }

  /**
   * A body-frame offset from the centre as a world arm.
   *
   * @param body The body.
   * @param offset The offset in its frame, metres.
   * @returns The world arm, metres.
   */
  export function arm(
    body: AutoMovieEngineXpbdBody,
    offset: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    /*
     * A body-frame offset from the centre as a world arm.
     * Parameter body: The body.
     * Parameter offset: The offset in its frame, metres.
     * Returns: The world arm, metres.
     */
    return AutoMovieEngineQuaternion.rotateVector(body.orientation, offset);
  }
}

/*
 * Record `to` among `from`'s joined partners.
 */
function link(
  joined: Map<AutoMovieEngineXpbdBody, Set<AutoMovieEngineXpbdBody>>,
  from: AutoMovieEngineXpbdBody,
  to: AutoMovieEngineXpbdBody,
): void {
  const partners: Set<AutoMovieEngineXpbdBody> | undefined = joined.get(from);
  if (partners === undefined) joined.set(from, new Set([to]));
  else partners.add(to);
}
