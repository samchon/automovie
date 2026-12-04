import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readXpbdWorldSnapshotState } from "../internal/xpbd-snapshot/readXpbdWorldSnapshotState";
import { replaceXpbdSnapshotJsonValue } from "../internal/xpbd-snapshot/replaceXpbdSnapshotJsonValue";
import { reviveXpbdSnapshotJsonValue } from "../internal/xpbd-snapshot/reviveXpbdSnapshotJsonValue";
import { writeXpbdWorldSnapshotState } from "../internal/xpbd-snapshot/writeXpbdWorldSnapshotState";
import type { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";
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
    return writeXpbdWorldSnapshotState(world);
  }

  /**
   * Fill an empty world with a state, giving every body, collider and joint its
   * recorded handle in the recorded order.
   *
   * @param state The state.
   * @param world An empty world built with the state's gravity.
   */
  export function read(state: IState, world: AutoMovieEngineXpbdWorld): void {
    readXpbdWorldSnapshotState(state, world);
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
    return replaceXpbdSnapshotJsonValue(_key, value);
  }

  /**
   * The JSON reviver that restores the negative zero `replace` marked.
   *
   * @param _key The property name.
   * @param value The parsed value.
   * @returns The value, or negative zero for the marker.
   */
  export function revive(_key: string, value: unknown): unknown {
    return reviveXpbdSnapshotJsonValue(_key, value);
  }
}
