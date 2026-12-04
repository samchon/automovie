import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdCollider } from "./AutoMovieEngineXpbdCollider";
import { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdSupportRows } from "./AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";

/**
 * The complete state of an extended position-based dynamics world
 * (`AutoMovieEngineXpbdWorld`) as plain data: its settings and next handle, and
 * every body's pose, previous pose, velocities, mass properties, wrench and set
 * kinematic pose, every collider's body, shape and material and every joint's
 * bodies, profile joint and motors, in creation order. Writing then reading
 * reproduces every float64 value and handle, so a restored world continues bit
 * for bit.
 */
export namespace AutoMovieEngineXpbdSnapshot {
  /**
   * A world's complete state, as `AutoMovieEngineXpbdWorld.takeSnapshot`
   * records it.
   */
  export interface IState {
    /** Contact collider references are handles in version 2. */
    format?: 2;

    /** World gravity. */
    gravity: IAutoMovieVector3;

    /** Substep, allowed error, contact frequency and the next handle. */
    settings: [number, number, number, number];

    /** Every body's state. */
    bodies: IBodyState[];

    /** Every collider's body handle, shape and material. */
    colliders: IColliderState[];

    /** Every joint's bodies, profile joint and motors. */
    joints: IJointState[];

    /** The last step's contacts, which controllers read before the next step. */
    contacts: IContactState[];

    /** Each articulation's warm active sets, by root body handle. */
    activeSets: IActiveSetState[];
  }

  /** One articulation's warm active sets in a snapshot. */
  export interface IActiveSetState {
    /** The root body's handle. */
    body: number;

    /** Level one's active keys. */
    first: string[];

    /** Level two's active keys. */
    second: string[];
  }

  /** One body's state in a snapshot. */
  export interface IBodyState {
    /** Handle. */
    handle: number;

    /** Whether dynamic. */
    dynamic: boolean;

    /**
     * Centre, rotation, previous centre and rotation, velocities, mass
     * properties and wrench.
     */
    values: number[];

    /** The set kinematic pose, if any. */
    next: IAutoMovieRigidTransform | null;
  }

  /** One collider's state in a snapshot. */
  export interface IColliderState {
    /** Handle. */
    handle: number;

    /** Its body's handle. */
    body: number;

    /** Its shape. */
    shape: IAutoMoviePhysicalShape;

    /** Friction, restitution and sensor flag. */
    material: [number, number, boolean];
  }

  /** One joint's state in a snapshot. */
  export interface IJointState {
    /** Handle. */
    handle: number;

    /** Parent and child body handles. */
    bodies: [number, number];

    /** The profile joint. */
    joint: IAutoMoviePhysicalJoint;

    /** Motors by axis. */
    motors: (AutoMovieEngineXpbdJoint.IMotor | null)[];
  }

  /** One contact of the last step in a snapshot. */
  export interface IContactState extends Omit<
    AutoMovieEngineXpbdWorld.IContact,
    "a" | "b"
  > {
    /** The first collider's handle in version 2. */
    a: number;

    /** The second collider's handle in version 2. */
    b: number;
  }

  /**
   * A world's complete state.
   *
   * @param world The world.
   * @returns Its state: settings, then every body, collider and joint in
   *   creation order.
   */
  export function write(world: AutoMovieEngineXpbdWorld): IState {
    let next: number = 0;
    for (const entries of [world.bodies, world.colliders, world.joints])
      for (const { handle } of entries) next = Math.max(next, handle + 1);
    return {
      format: 2,
      gravity: { ...world.gravity },
      settings: [
        world.timestep,
        world.allowedError,
        world.contactFrequency,
        next,
      ],
      bodies: world.bodies.map(
        (body: AutoMovieEngineXpbdBody): IBodyState => ({
          handle: body.handle,
          dynamic: body.dynamic,
          values: [
            ...AutoMovieEngineVector3.toTuple(body.center),
            ...quaternion(body.orientation),
            ...AutoMovieEngineVector3.toTuple(body.previousCenter),
            ...quaternion(body.previousOrientation),
            ...AutoMovieEngineVector3.toTuple(body.velocity),
            ...AutoMovieEngineVector3.toTuple(body.angularVelocity),
            body.bodyMass,
            ...AutoMovieEngineVector3.toTuple(body.centerOfMass),
            ...AutoMovieEngineVector3.toTuple(body.inertia),
            ...quaternion(body.inertiaRotation),
            body.gravityScale,
            ...AutoMovieEngineVector3.toTuple(body.force),
            ...AutoMovieEngineVector3.toTuple(body.torque),
          ],
          next: body.next === undefined ? null : structuredClone(body.next),
        }),
      ),
      colliders: world.colliders.map(
        (collider: AutoMovieEngineXpbdCollider): IColliderState => ({
          handle: collider.handle,
          body: collider.body.handle,
          shape: structuredClone(collider.shape),
          material: [collider.friction, collider.restitution, collider.sensor],
        }),
      ),
      joints: world.joints.map(
        (joint: AutoMovieEngineXpbdJoint): IJointState => ({
          handle: joint.handle,
          bodies: [joint.parent.handle, joint.child.handle],
          joint: structuredClone(joint.joint),
          motors: Array.from(
            joint.motors,
            (motor): AutoMovieEngineXpbdJoint.IMotor | null =>
              motor === undefined ? null : { ...motor },
          ),
        }),
      ),
      contacts: world.lastContacts().map(
        (contact: AutoMovieEngineXpbdWorld.IContact): IContactState => ({
          ...structuredClone({ ...contact, a: undefined, b: undefined }),
          a: contact.a.handle,
          b: contact.b.handle,
        }),
      ),
      activeSets: world.bodies.flatMap(
        (body: AutoMovieEngineXpbdBody): IActiveSetState[] =>
          body.activeSet === undefined
            ? []
            : [
                {
                  body: body.handle,
                  first: body.activeSet.first.map(writeWarmPlace),
                  second: body.activeSet.second.map(writeWarmPlace),
                },
              ],
      ),
    };
  }

  /**
   * Fill an empty world with a state, giving every body, collider and joint its
   * recorded handle in the recorded order.
   *
   * @param state The state.
   * @param world An empty world built with the state's gravity.
   */
  export function read(state: IState, world: AutoMovieEngineXpbdWorld): void {
    if (state.format !== undefined && state.format !== 2)
      throw new Error("Unsupported XPBD snapshot format");
    [world.timestep, world.allowedError, world.contactFrequency] =
      state.settings;
    const bodies: (AutoMovieEngineXpbdBody | undefined)[] = [];
    for (const entry of state.bodies) {
      const v: number[] = entry.values;
      const body: AutoMovieEngineXpbdBody = new AutoMovieEngineXpbdBody(
        entry.handle,
        entry.dynamic,
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 0, w: 1 },
      );
      body.center = { x: v[0]!, y: v[1]!, z: v[2]! };
      body.orientation = { x: v[3]!, y: v[4]!, z: v[5]!, w: v[6]! };
      body.previousCenter = { x: v[7]!, y: v[8]!, z: v[9]! };
      body.previousOrientation = { x: v[10]!, y: v[11]!, z: v[12]!, w: v[13]! };
      body.velocity = { x: v[14]!, y: v[15]!, z: v[16]! };
      body.angularVelocity = { x: v[17]!, y: v[18]!, z: v[19]! };
      body.bodyMass = v[20]!;
      body.centerOfMass = { x: v[21]!, y: v[22]!, z: v[23]! };
      body.inertia = { x: v[24]!, y: v[25]!, z: v[26]! };
      body.inertiaRotation = { x: v[27]!, y: v[28]!, z: v[29]!, w: v[30]! };
      body.gravityScale = v[31]!;
      body.force = { x: v[32]!, y: v[33]!, z: v[34]! };
      body.torque = { x: v[35]!, y: v[36]!, z: v[37]! };
      body.next = entry.next ?? undefined;
      world.bodies.push(body);
      bodies[entry.handle] = body;
    }
    for (const entry of state.colliders)
      world.colliders.push(
        new AutoMovieEngineXpbdCollider(
          entry.handle,
          bodies[entry.body]!,
          entry.shape,
          entry.material[0],
          entry.material[1],
          entry.material[2],
        ),
      );
    for (const entry of state.joints) {
      const joint: AutoMovieEngineXpbdJoint = new AutoMovieEngineXpbdJoint(
        entry.handle,
        bodies[entry.bodies[0]]!,
        bodies[entry.bodies[1]]!,
        entry.joint,
      );
      for (const [axis, motor] of entry.motors.entries())
        if (motor !== null) joint.motors[axis] = motor;
      world.adoptJoint(joint);
    }
    const colliders = new Map(
      world.colliders.map((collider) => [collider.handle, collider] as const),
    );
    const byIndex: boolean = legacyContactIndices(state, world, colliders);
    function collider(reference: number): AutoMovieEngineXpbdCollider {
      const found = byIndex
        ? world.colliders[reference]
        : colliders.get(reference);
      if (found === undefined) throw new Error("Unknown XPBD snapshot collider");
      return found;
    }
    world.adoptContacts(
      state.contacts.map(
        (entry: IContactState): AutoMovieEngineXpbdWorld.IContact => ({
          ...entry,
          a: collider(entry.a),
          b: collider(entry.b),
        }),
      ),
    );
    for (const entry of state.activeSets)
      bodies[entry.body]!.activeSet = {
        first: readWarmLevel(entry.first),
        second: readWarmLevel(entry.second),
      };
    world.resume(state.settings[3]);
  }

  /**
   * The JSON replacer that keeps a negative zero, which JSON writes as zero: it
   * becomes the marker string, every other value passes through.
   *
   * @param _key The property name.
   * @param value The value.
   * @returns The value or the marker.
   */
  export function replace(_key: string, value: unknown): unknown {
    return Object.is(value, -0) ? NEGATIVE_ZERO : value;
  }

  /**
   * The JSON reviver that restores the negative zero `replace` marked.
   *
   * @param _key The property name.
   * @param value The parsed value.
   * @returns The value, or negative zero for the marker.
   */
  export function revive(_key: string, value: unknown): unknown {
    return value === NEGATIVE_ZERO ? -0 : value;
  }
}

/*
 * Older snapshots used handles or indices without a discriminator. Restore
 * only when the references identify one unambiguous set of colliders.
 */
function legacyContactIndices(
  state: AutoMovieEngineXpbdSnapshot.IState,
  world: AutoMovieEngineXpbdWorld,
  colliders: ReadonlyMap<number, AutoMovieEngineXpbdCollider>,
): boolean {
  if (state.format !== undefined) return false;
  let indexed: boolean = true;
  let handled: boolean = true;
  let different: boolean = false;
  for (const { a, b } of state.contacts)
    for (const reference of [a, b]) {
      const index = world.colliders[reference];
      const handle = colliders.get(reference);
      indexed &&= index !== undefined;
      handled &&= handle !== undefined;
      different ||= index !== handle;
    }
  if (indexed && handled && different)
    throw new Error("Ambiguous legacy XPBD snapshot collider references");
  return indexed;
}

/** Encode a warm row with the snapshot's existing key grammar. */
function writeWarmPlace(
  [kind, owner, group, row]: AutoMovieEngineXpbdSupportRows.WarmPlace,
): string {
  if (kind === 0) return `n${owner}.${group}:${row}`;
  if (kind === 1)
    return `p${owner}.${group}:${row < 2 ? -1 : 1}${row % 2 === 0 ? -1 : 1}`;
  if (kind === 2) return `t${owner}.${group}:${row === 0 ? -1 : 1}`;
  if (kind === 3) return `c${owner}:${group}${row === 0 ? "-" : "+"}`;
  return `b${owner}`;
}

/** Read each snapshot key into the matching solver place once. */
function readWarmLevel(keys: readonly string[]): AutoMovieEngineXpbdSupportRows.WarmPlace[] {
  const active: AutoMovieEngineXpbdSupportRows.WarmPlace[] = [];
  for (const key of keys) {
    const patch = /^([npt])(\d+)\.(\d+):(-?\d+(?:-\d+)?)$/.exec(key);
    if (patch !== null) {
      const [kind, owner, group, row] = patch.slice(1);
      if (kind === "n") active.push([0, Number(owner), Number(group), Number(row)]);
      else if (kind === "p") {
        const place = ["-1-1", "-11", "1-1", "11"].indexOf(row!);
        if (place >= 0) active.push([1, Number(owner), Number(group), place]);
      } else if (row === "-1" || row === "1")
        active.push([2, Number(owner), Number(group), row === "-1" ? 0 : 1]);
      continue;
    }
    const cap = /^c(\d+):(\d+)([-+])$/.exec(key);
    if (cap !== null) active.push([3, Number(cap[1]), Number(cap[2]), cap[3] === "-" ? 0 : 1]);
    const bound = /^b(\d+)$/.exec(key);
    if (bound !== null) active.push([4, Number(bound[1]), 0, 0]);
  }
  return active;
}

/*
 * A quaternion's components.
 */
function quaternion(q: IAutoMovieQuaternion): [number, number, number, number] {
  return [q.x, q.y, q.z, q.w];
}

/*
 * The marker a negative zero becomes in snapshot JSON; no shape or joint
 * identity begins with a NUL.
 */
const NEGATIVE_ZERO: string = "\u0000-0";
