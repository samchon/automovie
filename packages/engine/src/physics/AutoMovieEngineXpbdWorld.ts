import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { groupXpbdContactManifolds } from "../internal/xpbd-contact/groupXpbdContactManifolds";
import { XpbdWorldRuntime } from "../internal/xpbd-world/XpbdWorldRuntime";
import { readXpbdWorldArm } from "../internal/xpbd-world/readXpbdWorldArm";
import { restoreXpbdWorldSnapshotBytes } from "../internal/xpbd-world/restoreXpbdWorldSnapshotBytes";
import { writeXpbdWorldSnapshotBytes } from "../internal/xpbd-world/writeXpbdWorldSnapshotBytes";
import type { AutoMovieEngineXpbdArticulation } from "./AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdCollider } from "./AutoMovieEngineXpbdCollider";
import type { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";

/**
 * The engine's rigid-body world, XPBD in plain TypeScript.
 *
 * After Müller et al. 2020, Algorithm 2, with compliance from Macklin et al.
 * 2016. Accuracy comes from substeps, one pass each (Macklin et al. 2019,
 * "Small Steps in Physics Simulation"). Every loop runs in creation order
 * over plain float64 state, so equal inputs repeat every bit, snapshots
 * included.
 */
export class AutoMovieEngineXpbdWorld {
  /** World gravitational acceleration, metres per second squared. */
  public readonly gravity: IAutoMovieVector3;

  /** Bodies in creation order. */
  public readonly bodies: AutoMovieEngineXpbdBody[] = [];

  /** Colliders in creation order. */
  public readonly colliders: AutoMovieEngineXpbdCollider[] = [];

  /**
   * Joints in creation order.
   *
   * Add them through `createJoint` or `adoptJoint`, which also record the
   * joined pair the contact pass skips.
   */
  public readonly joints: AutoMovieEngineXpbdJoint[] = [];

  /** The substep, seconds. */
  public timestep: number = 1 / 60;

  /** Contact depth left uncorrected, metres. */
  public allowedError: number = 0.001;

  /** Natural frequency of the contact spring, hertz. */
  public contactFrequency: number = 30;

  readonly #runtime: XpbdWorldRuntime;

  /** The current joint topology, in creation order. */
  public forest(): AutoMovieEngineXpbdArticulation.IForest {
    return this.#runtime.forest();
  }

  /**
   * Create an empty world.
   *
   * @param gravity World gravitational acceleration, metres per second squared.
   */
  public constructor(gravity: IAutoMovieVector3) {
    this.#runtime = new XpbdWorldRuntime(this, gravity);
    this.gravity = this.#runtime.gravity;
  }

  /**
   * Add a body with the next handle, last in creation order.
   *
   * Its mass properties are zero until `setMass`.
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
    return this.#runtime.createBody(dynamic, pose, gravityScale);
  }

  /**
   * Add a collider to a body with the next handle, last in creation order.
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
    return this.#runtime.createCollider(
      body,
      shape,
      friction,
      restitution,
      sensor,
    );
  }

  /**
   * Join two bodies with the next handle, last in creation order.
   *
   * The joined pair never collides.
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
    return this.#runtime.createJoint(joint, parent, child);
  }

  /**
   * Append a joint already built with its handle, as a restore does.
   *
   * The joined pair never collides.
   *
   * @param joint The joint, its bodies this world's; held, not copied.
   */
  public adoptJoint(joint: AutoMovieEngineXpbdJoint): void {
    this.#runtime.adoptJoint(joint);
  }

  /**
   * Prepare a step advancing one substep of `timestep` seconds.
   *
   * It integrates and predicts every body, detects contacts at the predicted
   * poses among pairs neither joined nor filtered, runs one position pass,
   * re-derives velocities, runs one velocity pass, then the joint motors.
   * Contacts stay readable until the next step. Without a dynamic body it
   * only moves kinematic bodies. Prepare it once colliders, joints and
   * settings stand.
   *
   * @param filter Whether two colliders may touch; every pair when absent.
   * @param substeps Steps one broad-phase sweep is widened to cover, such as
   *   the substeps of a frame. Contacts are the same for any value; a larger
   *   one sorts less often and tests more collected pairs per step.
   * @returns One step. Its argument is called once every body stands at its
   *   predicted pose and before contacts are detected there, with every
   *   collider's bounds at that pose by creation index, which detection
   *   reads too, so a caller may make a kinematic body dynamic that a
   *   predicted pose reaches; such a body must freeze its own inverse
   *   inertia, and its colliders' bounds are read again before detection.
   */
  public prepareStep(
    filter?: AutoMovieEngineXpbdWorld.Filter,
    substeps?: number,
  ): (
    predicted?: (boxes: readonly IAutoMoviePhysicalShapeBounds.IResult[]) => void,
  ) => void {
    return this.#runtime.prepareStep(filter, substeps);
  }

  /**
   * Read the last step's responding pairs, one manifold each.
   *
   * @returns Fresh manifolds, in pair order; their colliders are the world's.
   */
  public manifolds(): AutoMovieEngineXpbdWorld.IManifold[] {
    return this.#runtime.manifolds();
  }

  /**
   * Read the last step's overlaps involving a sensor collider.
   *
   * @returns Each overlapping pair, in pair order, as fresh records of the
   *   world's colliders.
   */
  public intersections(): AutoMovieEngineXpbdWorld.IIntersection[] {
    return this.#runtime.intersections();
  }

  /**
   * Copy the world's complete state, the last step's contacts included.
   *
   * @returns Owned bytes: the UTF-8 JSON of every body, collider, joint and
   *   setting in creation order, negative zeros marked so they survive.
   */
  public takeSnapshot(): Uint8Array {
    return writeXpbdWorldSnapshotBytes(this);
  }

  /**
   * Rebuild a world from its snapshot, handles, order and contacts kept.
   *
   * @param bytes A snapshot's bytes, as `takeSnapshot` wrote them.
   * @returns A new world.
   */
  public static restoreSnapshot(bytes: Uint8Array): AutoMovieEngineXpbdWorld {
    return restoreXpbdWorldSnapshotBytes(
      bytes,
      (gravity: IAutoMovieVector3): AutoMovieEngineXpbdWorld =>
        new AutoMovieEngineXpbdWorld(gravity),
    );
  }

  /**
   * Read the last step's contacts, sensors included.
   *
   * @returns The world's own records, read-only; a snapshot copies them.
   */
  public lastContacts(): readonly AutoMovieEngineXpbdWorld.IContact[] {
    return this.#runtime.lastContacts();
  }

  /**
   * Adopt a restored step's contacts as the last step's.
   *
   * @param contacts The contacts, their colliders this world's; held, not
   *   copied.
   */
  public adoptContacts(contacts: AutoMovieEngineXpbdWorld.IContact[]): void {
    this.#runtime.adoptContacts(contacts);
  }

  /**
   * Continue handle numbering after a restore.
   *
   * @param next The next handle to give: one past the largest restored handle.
   */
  public resume(next: number): void {
    this.#runtime.resume(next);
  }
}

/** Companion types of {@link AutoMovieEngineXpbdWorld}. */
export namespace AutoMovieEngineXpbdWorld {
  /** Responding contacts by collider pair, in creation order. */
  export type IPatches = readonly (readonly IContact[])[];
  /** A unit positional impulse at a point of a body. */
  export interface IPointImpulse {
    /** The body. */
    body: AutoMovieEngineXpbdBody;

    /** The world point it acts at, metres. */
    point: IAutoMovieVector3;

    /** Its unit world direction. */
    direction: IAutoMovieVector3;
  }

  /** The articulated response to unit impulses acting together. */
  export interface IPointResponse {
    /**
     * The row's generalised inverse mass.
     *
     * Each impulse's direction against its point's displacement under all.
     */
    weight: number;

    /**
     * Hold every free axis the scaled response would carry past a bound.
     *
     * The tree is factored again, so the response must be read again.
     *
     * @param scale The multiplier, newton seconds squared.
     * @returns Whether any axis was newly held.
     */
    limit(scale: number): boolean;

    /**
     * Move the trees by the scaled response.
     *
     * The root moves by its change, other bodies by their joints' model.
     *
     * @param scale The multiplier, newton seconds squared.
     */
    apply(scale: number): void;
  }
  /**
   * The wrench an articulation's supports should give its root this step.
   *
   * The floating base's momentum task of whole-body control (Herzog et al.
   * 2016; Wensing and Orin 2013), produced through joints and ground.
   */
  export interface IRootTask {
    /** The point the moment is taken about, world metres. */
    origin: IAutoMovieVector3;

    /** The requested force, newtons. */
    force: IAutoMovieVector3;

    /** The requested moment about the origin, newton metres. */
    torque: IAutoMovieVector3;

    /**
     * Largest floor normal force of each support leaving the stance, newtons.
     *
     * A foot ramps its bound to zero before it lifts (Herzog et al. 2016, 5.3).
     */
    bounds?: readonly AutoMovieEngineXpbdWorld.IBound[];

    /**
     * Tree bodies whose floor contacts the task ignores, as a swing foot.
     *
     * Only the contact passes act on them, so the motors lift them.
     */
    released?: readonly AutoMovieEngineXpbdBody[];

    /**
     * Tree bodies kept as stance supports, pressing the floor or not.
     *
     * Their joints to the root stay unknowns with motion rows, so a planted
     * foot at zero load keeps its leg's posture.
     */
    stance?: readonly AutoMovieEngineXpbdBody[];

    /**
     * The root's world angular velocity asked after the step, radians/second.
     *
     * A motion row beside the posture's, so the trunk's servo acts through the
     * joint motion the wrench leaves free.
     */
    spin?: IAutoMovieVector3;

    /** IHMC's weighted objective, replacing the unit force and moment rows. */
    objective?: AutoMovieEngineXpbdWorld.IObjective;
  }

  /**
   * IHMC's whole-body objective over the contact wrench.
   *
   * The weighted linear momentum rate, the yaw rate when selected
   * (`LinearMomentumRateControlModule` l.417-424), and the centre-of-pressure
   * command (`CoPObjectiveCalculator.computeTask` l.15-48). The moment rows
   * are not asked.
   */
  export interface IObjective {
    /** Each axis's weight on the force's residual, world x, y and z. */
    force: IAutoMovieVector3;

    /** The yaw momentum rate command, zero yaw moment, when selected. */
    yaw?: IObjectiveYaw;

    /** The centre-of-pressure command, when given. */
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

    /** Combined Coulomb friction coefficient the pair used this step. */
    friction: number;

    /** The patch points. */
    points: IManifoldPoint[];
  }

  /** One point of a responding manifold. */
  export interface IManifoldPoint {
    /** World midpoint of the two witnesses, metres. */
    point: IAutoMovieVector3;

    /** Signed distance where the step found the contact; negative pressing. */
    separation: number;

    /**
     * Normal impulse the step transferred, newton seconds.
     *
     * The position passes' multiplier over the substep plus the velocity
     * passes' impulse.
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

  /** One contact of a step with its witnesses and multipliers. */
  export interface IContact {
    /** The first collider. */
    a: AutoMovieEngineXpbdCollider;

    /** The second collider. */
    b: AutoMovieEngineXpbdCollider;

    /** The pair's index among the touching pairs, shared per manifold. */
    pair: number;

    /** Unit world normal from the first collider to the second, fixed. */
    normal: IAutoMovieVector3;

    /** The first witness in the first body's frame, from its centre, metres. */
    localA: IAutoMovieVector3;

    /** The second witness in the second body's frame, from its centre. */
    localB: IAutoMovieVector3;

    /** Combined Coulomb friction coefficient. */
    friction: number;

    /** Combined restitution coefficient. */
    restitution: number;

    /** Normal multiplier accumulated this step, newton seconds squared. */
    normalLambda: number;

    /** Tangential multiplier accumulated this step, newton seconds squared. */
    tangentLambda: IAutoMovieVector3;
    /** Dynamic friction impulse of this step's velocity passes, N·s. */
    tangentImpulse: number;

    /** That friction as the first body's vector impulse, newton seconds. */
    frictionImpulse: IAutoMovieVector3;

    /** The patch's torsional friction radius, metres; zero for one point. */
    twistRadius: number;

    /** Torsional multiplier on the first body this step, N·m·s². */
    twistLambda: number;

    /** Dynamic torsional friction impulse of the velocity passes, N·m·s. */
    twistImpulse: number;

    /** Normal approach speed at detection, m/s; positive closing. */
    approach: number;

    /** Signed distance at the end of the step, metres. */
    separation: number;

    /** Signed distance at detection, before any correction, metres. */
    detected: number;

    /** The velocity passes' normal impulse, N·s; positive separating. */
    velocityImpulse: number;
  }

  /** Test whether two colliders may respond and report overlaps. */
  export type Filter = (
    a: AutoMovieEngineXpbdCollider,
    b: AutoMovieEngineXpbdCollider,
  ) => boolean;

  /** A position pass's articulated response along joints' free axes. */
  export interface IArticulationResponder {
    /**
     * Test whether a body's corrections go through a prepared tree.
     *
     * It must be dynamic, jointed and in a tree a contact of the pass touches.
     *
     * @param body The body.
     * @returns Whether its corrections go through its tree.
     */
    has(body: AutoMovieEngineXpbdBody): boolean;

    /**
     * Read the trees' response to unit impulses acting together.
     *
     * @param impulses Unit impulses on bodies the responder has.
     * @returns The row's response; null outside a prepared tree or when a tree
     *   is singular.
     */
    respond(impulses: readonly IPointImpulse[]): IPointResponse | null;
  }

  /**
   * Group the responding contacts by collider pair, sensors left out.
   *
   * @param contacts The step's contacts, the points of one pair adjacent.
   * @returns One array per pair; the contacts are the given records.
   * @returns The row's response, or none.
   */
  export function manifolds(
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
  ): AutoMovieEngineXpbdWorld.IContact[][] {
    return groupXpbdContactManifolds(contacts);
  }

  /**
   * Turn a body-frame offset from the centre into a world arm.
   *
   * @param body The body.
   * @param offset The offset in its frame, metres.
   * @returns The world arm, metres.
   */
  export function arm(
    body: AutoMovieEngineXpbdBody,
    offset: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return readXpbdWorldArm(body, offset);
  }
}
