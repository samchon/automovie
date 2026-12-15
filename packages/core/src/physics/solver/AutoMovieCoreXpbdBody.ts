import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IXpbdBodyMobility } from "../../internal/xpbd-body/IXpbdBodyMobility";
import { addXpbdBodyPointForce } from "../../internal/xpbd-body/addXpbdBodyPointForce";
import { applyXpbdBodyPointImpulse } from "../../internal/xpbd-body/applyXpbdBodyPointImpulse";
import { freezeXpbdBodyInverseInertia } from "../../internal/xpbd-body/freezeXpbdBodyInverseInertia";
import { placeXpbdBody } from "../../internal/xpbd-body/placeXpbdBody";
import { prepareXpbdBodyInverseInertia } from "../../internal/xpbd-body/prepareXpbdBodyInverseInertia";
import { prepareXpbdBodyWorldInertia } from "../../internal/xpbd-body/prepareXpbdBodyWorldInertia";
import { readXpbdBodyFrozenInverseInertia } from "../../internal/xpbd-body/readXpbdBodyFrozenInverseInertia";
import { readXpbdBodyInverseMass } from "../../internal/xpbd-body/readXpbdBodyInverseMass";
import { readXpbdBodyNextRotation } from "../../internal/xpbd-body/readXpbdBodyNextRotation";
import { readXpbdBodyNextTranslation } from "../../internal/xpbd-body/readXpbdBodyNextTranslation";
import { readXpbdBodyPointVelocity } from "../../internal/xpbd-body/readXpbdBodyPointVelocity";
import { readXpbdBodyTranslation } from "../../internal/xpbd-body/readXpbdBodyTranslation";
import { setXpbdBodyDynamic } from "../../internal/xpbd-body/setXpbdBodyDynamic";
import { setXpbdBodyMass } from "../../internal/xpbd-body/setXpbdBodyMass";
import { setXpbdBodyMobility } from "../../internal/xpbd-body/setXpbdBodyMobility";
import { setXpbdBodyNextRotation } from "../../internal/xpbd-body/setXpbdBodyNextRotation";
import { setXpbdBodyNextTranslation } from "../../internal/xpbd-body/setXpbdBodyNextTranslation";
import { setXpbdBodyRotation } from "../../internal/xpbd-body/setXpbdBodyRotation";
import { setXpbdBodyTranslation } from "../../internal/xpbd-body/setXpbdBodyTranslation";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreXpbdSupportRows } from "../contact/AutoMovieCoreXpbdSupportRows";
import type { AutoMovieCoreXpbdWorld } from "./AutoMovieCoreXpbdWorld";

/**
 * A rigid body of the XPBD world (Müller et al. 2020).
 *
 * Readers see the body frame's pose; the solver moves the centre of mass,
 * which sits at `centerOfMass` in that frame. A kinematic body has no inverse
 * mass or inertia, and each step carries it to its set pose. Forces and
 * torques accumulate until cleared. The world mutates these records during a
 * step.
 */
export class AutoMovieCoreXpbdBody {
  /** Its handle, unique in its world. */
  public readonly handle: number;

  /** Whether forces and corrections move it. */
  public get dynamic(): boolean {
    return this.mobility.dynamic;
  }

  public set dynamic(dynamic: boolean) {
    setXpbdBodyMobility(this.mobility, this, dynamic);
  }

  private readonly mobility: IXpbdBodyMobility;

  /** Register the world's callback for a change of kind. */
  public onDynamicChange(changed: () => void): void {
    this.mobility.changed = changed;
  }

  /** World centre of mass, metres. */
  public center: IAutoMovieVector3;

  /** World rotation of the body frame. */
  public orientation: IAutoMovieQuaternion;

  /** The centre at the start of the current step. */
  public previousCenter: IAutoMovieVector3;

  /** The rotation at the start of the current step. */
  public previousOrientation: IAutoMovieQuaternion;

  /** Linear velocity of the centre of mass, metres per second. */
  public velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** Angular velocity, world radians per second. */
  public angularVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** Mass, kilograms. */
  public bodyMass: number = 0;

  /** Centre of mass in the body frame, metres. */
  public centerOfMass: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** Principal moments, kilogram square metres. */
  public inertia: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** Rotation from the principal inertia frame to the body frame. */
  public inertiaRotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  /** Film second until which a contact or blow softens tracking, if any. */
  public softened: number | undefined;

  /**
   * The ground-reaction wrench asked of the supports this step.
   *
   * On an articulation's root body; set by the controllers, read by the
   * motors' solve and cleared by the step.
   */
  public rootTask: AutoMovieCoreXpbdWorld.IRootTask | undefined;

  /**
   * The last support cascade's active sets, warm-starting the next solve.
   *
   * On an articulation's root body; snapshots keep them, so a restored world
   * continues bit for bit.
   */
  public activeSet: AutoMovieCoreXpbdSupportRows.IWarm | undefined;

  /** Multiplier on world gravity. */
  public gravityScale: number = 1;

  /** Accumulated world force at the centre, newtons. */
  public force: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** Accumulated world torque, newton metres. */
  public torque: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** The world inverse inertia frozen for the current substep, row-major. */
  public frozen: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];

  /** A kinematic body's pose at the next step's end; absent, it holds. */
  public next: IAutoMovieRigidTransform | undefined;

  /**
   * Create a body at a pose.
   *
   * @param handle Its handle, unique in its world.
   * @param dynamic Whether forces and corrections move it.
   * @param position World position of the body frame's origin, metres.
   * @param rotation World rotation of the body frame.
   */
  public constructor(
    handle: number,
    dynamic: boolean,
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) {
    this.handle = handle;
    this.mobility = { dynamic, changed: undefined };
    this.orientation = AutoMovieCoreQuaternion.normalize(rotation);
    this.center = { ...position };
    this.previousCenter = { ...position };
    this.previousOrientation = { ...this.orientation };
  }

  /**
   * Read the body frame origin's world position, `c - R com`.
   *
   * @returns A fresh vector, world metres.
   */
  public translation(): IAutoMovieVector3 {
    return readXpbdBodyTranslation(this);
  }

  /**
   * Read the body frame's world rotation.
   *
   * @returns A fresh unit quaternion.
   */
  public rotation(): IAutoMovieQuaternion {
    return { ...this.orientation };
  }

  /**
   * Read the world centre of mass.
   *
   * @returns A fresh vector, world metres.
   */
  public worldCom(): IAutoMovieVector3 {
    return { ...this.center };
  }

  /**
   * Place the body frame at a pose, keeping velocities and previous pose.
   *
   * The centre becomes `p + R com` under the normalised rotation.
   *
   * @param position World origin, metres.
   * @param rotation World rotation; normalised here.
   */
  public place(
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): void {
    placeXpbdBody(this, position, rotation);
  }

  /**
   * Set the mass properties, keeping the body frame's pose.
   *
   * The centre and previous centre move together, adding no velocity.
   *
   * @param mass Kilograms.
   * @param centerOfMass Body-frame centre, metres.
   * @param inertia Principal moments, kilogram square metres.
   * @param inertiaRotation Principal frame in the body frame; normalised here.
   */
  public setMass(
    mass: number,
    centerOfMass: IAutoMovieVector3,
    inertia: IAutoMovieVector3,
    inertiaRotation: IAutoMovieQuaternion,
  ): void {
    setXpbdBodyMass(this, mass, centerOfMass, inertia, inertiaRotation);
  }

  /**
   * Read the mass in kilograms; zero until `setMass`, whatever the kind.
   *
   * @returns The mass.
   */
  public mass(): number {
    return this.bodyMass;
  }

  /**
   * Read the corrections' inverse mass.
   *
   * Zero for a kinematic body or one without positive mass.
   *
   * @returns Per kilogram.
   */
  public inverseMass(): number {
    return readXpbdBodyInverseMass(this);
  }

  /**
   * Apply the world inverse inertia, `R I⁻¹ Rᵀ v`, to a world vector.
   *
   * `R` is the body rotation times the inertia rotation. Zero for a kinematic
   * body; a zero principal moment gives zero on its axis.
   *
   * @param v A world vector.
   * @returns The product, world frame, per kilogram square metre.
   */
  public inverseInertia(v: IAutoMovieVector3): IAutoMovieVector3 {
    return prepareXpbdBodyInverseInertia(this)(v);
  }

  /**
   * Freeze the world inverse inertia for the substep's corrections.
   *
   * The world calls it once a substep, after prediction, so the effective
   * inertia holds over the constraint iterations. The matrix is row-major.
   */
  public freezeInverseInertia(): void {
    freezeXpbdBodyInverseInertia(this);
  }

  /**
   * Apply the last frozen world inverse inertia to a world vector.
   *
   * Zero for a kinematic body.
   *
   * @param v A world vector.
   * @returns The product, world frame, per kilogram square metre.
   */
  public frozenInverseInertia(v: IAutoMovieVector3): IAutoMovieVector3 {
    return readXpbdBodyFrozenInverseInertia(this, v);
  }

  /**
   * Apply the world inertia, `R I Rᵀ v`, to a world vector.
   *
   * @param v A world vector.
   * @returns The product, world frame, times kilogram square metres.
   */
  public worldInertia(v: IAutoMovieVector3): IAutoMovieVector3 {
    return this.prepareWorldInertia()(v);
  }

  /** Prepare the world inertia map at the current orientation. */
  public prepareWorldInertia(): (v: IAutoMovieVector3) => IAutoMovieVector3 {
    return prepareXpbdBodyWorldInertia(this);
  }

  /**
   * Read the centre of mass's linear velocity.
   *
   * @returns A fresh vector, world metres per second.
   */
  public linvel(): IAutoMovieVector3 {
    return { ...this.velocity };
  }

  /**
   * Read the angular velocity.
   *
   * @returns A fresh vector, world radians per second.
   */
  public angvel(): IAutoMovieVector3 {
    return { ...this.angularVelocity };
  }

  /**
   * Set the centre's linear velocity; the next step integrates from it.
   *
   * @param v World metres per second.
   */
  public setLinvel(v: IAutoMovieVector3): void {
    this.velocity = { ...v };
  }

  /**
   * Set the angular velocity; the next step integrates from it.
   *
   * @param w World radians per second.
   */
  public setAngvel(w: IAutoMovieVector3): void {
    this.angularVelocity = { ...w };
  }

  /**
   * Read the material point's velocity at a world position, `v + w × (p - c)`.
   *
   * @param point World metres.
   * @returns World metres per second.
   */
  public velocityAtPoint(point: IAutoMovieVector3): IAutoMovieVector3 {
    return readXpbdBodyPointVelocity(this, point);
  }

  /**
   * Apply an impulse at a world point.
   *
   * `v += p / m` and `w += I⁻¹ ((x - c) × p)`; a kinematic body ignores it.
   *
   * @param impulse World newton seconds.
   * @param point World metres.
   */
  public applyImpulseAtPoint(
    impulse: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): void {
    applyXpbdBodyPointImpulse(this, impulse, point);
  }

  /**
   * Accumulate a force at the centre of mass until `resetForces`.
   *
   * @param force World newtons.
   */
  public addForce(force: IAutoMovieVector3): void {
    this.force = AutoMovieCoreVector3.add(this.force, force);
  }

  /**
   * Accumulate a torque until `resetTorques`.
   *
   * @param torque World newton metres.
   */
  public addTorque(torque: IAutoMovieVector3): void {
    this.torque = AutoMovieCoreVector3.add(this.torque, torque);
  }

  /**
   * Accumulate a force at a world point, with its moment about the centre.
   *
   * @param force World newtons.
   * @param point World metres.
   */
  public addForceAtPoint(
    force: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): void {
    addXpbdBodyPointForce(this, force, point);
  }

  /** Clear the accumulated force to zero. */
  public resetForces(): void {
    this.force = { x: 0, y: 0, z: 0 };
  }

  /** Clear the accumulated torque to zero. */
  public resetTorques(): void {
    this.torque = { x: 0, y: 0, z: 0 };
  }

  /**
   * Read the accumulated force.
   *
   * @returns A fresh vector, world newtons.
   */
  public userForce(): IAutoMovieVector3 {
    return { ...this.force };
  }

  /**
   * Read the accumulated torque.
   *
   * @returns A fresh vector, world newton metres.
   */
  public userTorque(): IAutoMovieVector3 {
    return { ...this.torque };
  }

  /**
   * Test whether forces and corrections move the body.
   *
   * @returns True for a dynamic body.
   */
  public isDynamic(): boolean {
    return this.dynamic;
  }

  /**
   * Test whether the body follows set poses.
   *
   * @returns True for a kinematic body.
   */
  public isKinematic(): boolean {
    return !this.dynamic;
  }

  /**
   * Make the body dynamic or kinematic, dropping any set kinematic pose.
   *
   * Pose and velocities are kept.
   *
   * @param dynamic Whether it becomes dynamic.
   */
  public setDynamic(dynamic: boolean): void {
    setXpbdBodyDynamic(this, dynamic);
  }

  /**
   * Move the body frame's origin, keeping rotation and velocities.
   *
   * The previous centre follows, so the move adds no velocity.
   *
   * @param position World metres.
   */
  public setTranslation(position: IAutoMovieVector3): void {
    setXpbdBodyTranslation(this, position);
  }

  /**
   * Turn the body frame about its origin, keeping velocities.
   *
   * The previous pose follows, so the turn adds no velocity.
   *
   * @param rotation World rotation; normalised here.
   */
  public setRotation(rotation: IAutoMovieQuaternion): void {
    setXpbdBodyRotation(this, rotation);
  }

  /**
   * Read a kinematic body's position at the next step's end.
   *
   * @returns A fresh vector, world metres; the current position when none is
   *   set.
   */
  public nextTranslation(): IAutoMovieVector3 {
    return readXpbdBodyNextTranslation(this);
  }

  /**
   * Read a kinematic body's rotation at the next step's end.
   *
   * @returns A fresh unit quaternion; the current rotation when none is set.
   */
  public nextRotation(): IAutoMovieQuaternion {
    return readXpbdBodyNextRotation(this);
  }

  /**
   * Set a kinematic body's position at the next step's end.
   *
   * The set or current rotation is kept; the step consumes the pose.
   *
   * @param position World metres.
   */
  public setNextKinematicTranslation(position: IAutoMovieVector3): void {
    setXpbdBodyNextTranslation(this, position);
  }

  /**
   * Set a kinematic body's rotation at the next step's end.
   *
   * The set or current position is kept; the step consumes the pose.
   *
   * @param rotation World rotation.
   */
  public setNextKinematicRotation(rotation: IAutoMovieQuaternion): void {
    setXpbdBodyNextRotation(this, rotation);
  }
}
