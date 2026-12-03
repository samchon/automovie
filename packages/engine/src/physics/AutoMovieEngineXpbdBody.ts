import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineXpbdInertia } from "./AutoMovieEngineXpbdInertia";
import type { AutoMovieEngineXpbdSupportRows } from "./AutoMovieEngineXpbdSupportRows";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";

/**
 * One rigid body of the engine's extended position-based dynamics world
 * (`AutoMovieEngineXpbdWorld`; Mueller, Macklin, Chentanez, Jeschke and Kim 2020,
 * "Detailed Rigid Body Simulation with Extended Position Based Dynamics").
 *
 * The body frame's origin and rotation are the pose its readers see; the centre
 * of mass lies at `centerOfMass` in that frame, and the solver moves the centre
 * (`center`). Linear velocity is the centre's, angular velocity is in world
 * radians per second. A kinematic body has no inverse mass or inertia:
 * corrections never move it, and each step carries it to the pose set for the
 * step's end. Forces and torques accumulate until cleared and act through the
 * next integration. The world owns and mutates these records during a step.
 */
export class AutoMovieEngineXpbdBody {
  /** Its handle, unique in its world. */
  public readonly handle: number;

  /** Whether forces and corrections move it. */
  public get dynamic(): boolean {
    return this.movable;
  }

  public set dynamic(dynamic: boolean) {
    if (this.movable === dynamic) return;
    this.movable = dynamic;
    this.dynamicChanged?.();
  }

  private movable: boolean;

  private dynamicChanged: (() => void) | undefined;

  /** Invalidate the owning world's joint topology when this body changes kind. */
  public onDynamicChange(changed: () => void): void {
    this.dynamicChanged = changed;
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

  /**
   * The film second until which the segment's tracking stays softened after a
   * contact or a blow; absent, none softened it.
   */
  public softened: number | undefined;

  /**
   * The ground-reaction wrench the root controller asks of the supports this
   * step, on an articulation's root body: set by the controllers before the
   * world's step, read by the motors' solve and cleared by the step.
   */
  public rootTask: AutoMovieEngineXpbdWorld.IRootTask | undefined;

  /**
   * The active sets of the last support cascade, on an articulation's root
   * body: the warm start of the next substep's solve, kept across steps and in
   * snapshots so a restored world continues bit for bit.
   */
  public activeSet: AutoMovieEngineXpbdSupportRows.IWarm | undefined;

  /** Multiplier on world gravity. */
  public gravityScale: number = 1;

  /** Accumulated world force at the centre, newtons. */
  public force: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** Accumulated world torque, newton metres. */
  public torque: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** The world inverse inertia frozen for the current substep, row-major. */
  public frozen: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];

  /**
   * The body-frame pose a kinematic body reaches at the end of the next step;
   * absent, it holds.
   */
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
    this.movable = dynamic;
    this.orientation = AutoMovieEngineQuaternion.normalize(rotation);
    this.center = { ...position };
    this.previousCenter = { ...position };
    this.previousOrientation = { ...this.orientation };
  }

  /**
   * World position of the body frame's origin: the centre of mass less the
   * rotated body-frame centre, `c - R com`.
   *
   * @returns A fresh vector, world metres.
   */
  public translation(): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      this.center,
      AutoMovieEngineQuaternion.rotateVector(
        this.orientation,
        this.centerOfMass,
      ),
    );
  }

  /**
   * World rotation of the body frame.
   *
   * @returns A fresh unit quaternion.
   */
  public rotation(): IAutoMovieQuaternion {
    return { ...this.orientation };
  }

  /**
   * World centre of mass.
   *
   * @returns A fresh vector, world metres.
   */
  public worldCom(): IAutoMovieVector3 {
    return { ...this.center };
  }

  /**
   * Place the body frame at a pose, keeping its velocities and its previous
   * pose: the centre becomes `p + R com` under the normalised rotation.
   *
   * @param position World origin, metres.
   * @param rotation World rotation; normalised here.
   */
  public place(
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): void {
    this.orientation = AutoMovieEngineQuaternion.normalize(rotation);
    this.center = AutoMovieEngineVector3.add(
      position,
      AutoMovieEngineQuaternion.rotateVector(this.orientation, this.centerOfMass),
    );
  }

  /**
   * Set the mass properties, keeping the body frame's pose: the centre moves to
   * the new body-frame centre and the previous centre follows it, so the change
   * adds no velocity at the next derivation.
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
    const origin: IAutoMovieVector3 = this.translation();
    this.bodyMass = mass;
    this.centerOfMass = { ...centerOfMass };
    this.inertia = { ...inertia };
    this.inertiaRotation = AutoMovieEngineQuaternion.normalize(inertiaRotation);
    this.place(origin, this.orientation);
    this.previousCenter = { ...this.center };
  }

  /**
   * Mass, kilograms; zero until `setMass`, whatever the body's kind.
   *
   * @returns The mass.
   */
  public mass(): number {
    return this.bodyMass;
  }

  /**
   * Inverse mass the corrections use: zero for a kinematic body and for a body
   * without positive mass.
   *
   * @returns Per kilogram.
   */
  public inverseMass(): number {
    return this.dynamic && this.bodyMass > 0 ? 1 / this.bodyMass : 0;
  }

  /**
   * The world inverse inertia applied to a world vector, `R I^-1 R^T v`, with
   * `R` the body rotation times its inertia rotation; zero for a kinematic
   * body.
   *
   * A zero principal moment contributes zero on its axis.
   *
   * @param v A world vector.
   * @returns The product, world frame, per kilogram square metre.
   */
  public inverseInertia(v: IAutoMovieVector3): IAutoMovieVector3 {
    return this.prepareInverseInertia()(v);
  }

  private prepareInverseInertia(): (v: IAutoMovieVector3) => IAutoMovieVector3 {
    if (!this.dynamic) return () => ({ x: 0, y: 0, z: 0 });
    const inertia: IAutoMovieVector3 = this.inertia;
    return AutoMovieEngineXpbdInertia.prepareApply(
      this.orientation,
      this.inertiaRotation,
      (local: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: inertia.x > 0 ? local.x / inertia.x : 0,
        y: inertia.y > 0 ? local.y / inertia.y : 0,
        z: inertia.z > 0 ? local.z / inertia.z : 0,
      }),
    );
  }

  /**
   * Freeze the world inverse inertia at the current orientation for the
   * substep's corrections: the world calls it once a substep, after the
   * predicted pose, as solvers hold the effective inertia fixed over a step's
   * constraint iterations. The matrix is row-major, its columns the map's
   * images of the world axes.
   */
  public freezeInverseInertia(): void {
    this.frozen = AutoMovieEngineXpbdInertia.freeze(this.prepareInverseInertia());
  }

  /**
   * The frozen world inverse inertia applied to a world vector; zero for a
   * kinematic body. It reads the matrix of the last `freezeInverseInertia`.
   *
   * @param v A world vector.
   * @returns The product, world frame, per kilogram square metre.
   */
  public frozenInverseInertia(v: IAutoMovieVector3): IAutoMovieVector3 {
    if (!this.dynamic) return { x: 0, y: 0, z: 0 };
    return AutoMovieEngineXpbdInertia.multiply(this.frozen, v);
  }

  /**
   * The world inertia applied to a world vector, `R I R^T v`, with `R` the body
   * rotation times its inertia rotation.
   *
   * @param v A world vector.
   * @returns The product, world frame, times kilogram square metres.
   */
  public worldInertia(v: IAutoMovieVector3): IAutoMovieVector3 {
    return this.prepareWorldInertia()(v);
  }

  /** The world inertia map at the body's current orientation. */
  public prepareWorldInertia(): (v: IAutoMovieVector3) => IAutoMovieVector3 {
    const inertia: IAutoMovieVector3 = this.inertia;
    return AutoMovieEngineXpbdInertia.prepareApply(
      this.orientation,
      this.inertiaRotation,
      (local: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: local.x * inertia.x,
        y: local.y * inertia.y,
        z: local.z * inertia.z,
      }),
    );
  }

  /**
   * Linear velocity of the centre of mass.
   *
   * @returns A fresh vector, world metres per second.
   */
  public linvel(): IAutoMovieVector3 {
    return { ...this.velocity };
  }

  /**
   * Angular velocity.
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
   * The velocity of the material point at a world position: `v + w x (p - c)`.
   *
   * @param point World metres.
   * @returns World metres per second.
   */
  public velocityAtPoint(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      this.velocity,
      AutoMovieEngineVector3.cross(
        this.angularVelocity,
        AutoMovieEngineVector3.subtract(point, this.center),
      ),
    );
  }

  /**
   * Apply an impulse at a world point: `v += p / m`, `w += I^-1 ((x - c) x p)`;
   * a kinematic body ignores it.
   *
   * @param impulse World newton seconds.
   * @param point World metres.
   */
  public applyImpulseAtPoint(
    impulse: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): void {
    if (!this.dynamic) return;
    this.velocity = AutoMovieEngineVector3.add(
      this.velocity,
      AutoMovieEngineVector3.scale(impulse, this.inverseMass()),
    );
    this.angularVelocity = AutoMovieEngineVector3.add(
      this.angularVelocity,
      this.inverseInertia(
        AutoMovieEngineVector3.cross(AutoMovieEngineVector3.subtract(point, this.center), impulse),
      ),
    );
  }

  /**
   * Accumulate a force at the centre of mass; it acts through the next
   * integration and stays until `resetForces`.
   *
   * @param force World newtons.
   */
  public addForce(force: IAutoMovieVector3): void {
    this.force = AutoMovieEngineVector3.add(this.force, force);
  }

  /**
   * Accumulate a torque; it acts through the next integration and stays until
   * `resetTorques`.
   *
   * @param torque World newton metres.
   */
  public addTorque(torque: IAutoMovieVector3): void {
    this.torque = AutoMovieEngineVector3.add(this.torque, torque);
  }

  /**
   * Accumulate a force at a world point: the force at the centre plus its
   * moment about it.
   *
   * @param force World newtons.
   * @param point World metres.
   */
  public addForceAtPoint(
    force: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): void {
    this.addForce(force);
    this.addTorque(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(point, this.center),
        force,
      ),
    );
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
   * The accumulated force.
   *
   * @returns A fresh vector, world newtons.
   */
  public userForce(): IAutoMovieVector3 {
    return { ...this.force };
  }

  /**
   * The accumulated torque.
   *
   * @returns A fresh vector, world newton metres.
   */
  public userTorque(): IAutoMovieVector3 {
    return { ...this.torque };
  }

  /**
   * Whether forces and corrections move the body.
   *
   * @returns True for a dynamic body.
   */
  public isDynamic(): boolean {
    return this.dynamic;
  }

  /**
   * Whether the body follows set poses.
   *
   * @returns True for a kinematic body.
   */
  public isKinematic(): boolean {
    return !this.dynamic;
  }

  /**
   * Make the body dynamic or kinematic, keeping its pose and velocities and
   * dropping any set kinematic pose.
   *
   * @param dynamic Whether it becomes dynamic.
   */
  public setDynamic(dynamic: boolean): void {
    this.dynamic = dynamic;
    this.next = undefined;
  }

  /**
   * Move the body frame's origin, keeping its rotation and velocities; the
   * previous centre follows, so the move adds no velocity at the next
   * derivation.
   *
   * @param position World metres.
   */
  public setTranslation(position: IAutoMovieVector3): void {
    this.place(position, this.orientation);
    this.previousCenter = { ...this.center };
  }

  /**
   * Turn the body frame about its origin, keeping its velocities; the previous
   * pose follows, so the turn adds no velocity at the next derivation.
   *
   * @param rotation World rotation; normalised here.
   */
  public setRotation(rotation: IAutoMovieQuaternion): void {
    this.place(this.translation(), rotation);
    this.previousCenter = { ...this.center };
    this.previousOrientation = { ...this.orientation };
  }

  /**
   * The body-frame position a kinematic body reaches at the end of the next
   * step.
   *
   * @returns A fresh vector, world metres; the current position when none is
   *   set.
   */
  public nextTranslation(): IAutoMovieVector3 {
    return this.next ? { ...this.next.position } : this.translation();
  }

  /**
   * The rotation a kinematic body reaches at the end of the next step.
   *
   * @returns A fresh unit quaternion; the current rotation when none is set.
   */
  public nextRotation(): IAutoMovieQuaternion {
    return this.next ? { ...this.next.rotation } : this.rotation();
  }

  /**
   * Set the body-frame position a kinematic body reaches at the end of the next
   * step; the set rotation, or the current one, is kept. The step consumes the
   * pose.
   *
   * @param position World metres.
   */
  public setNextKinematicTranslation(position: IAutoMovieVector3): void {
    this.next = {
      position: { ...position },
      rotation: this.next?.rotation ?? this.rotation(),
    };
  }

  /**
   * Set the rotation a kinematic body reaches at the end of the next step; the
   * set position, or the current one, is kept. The step consumes the pose.
   *
   * @param rotation World rotation.
   */
  public setNextKinematicRotation(rotation: IAutoMovieQuaternion): void {
    this.next = {
      position: this.next?.position ?? this.translation(),
      rotation: { ...rotation },
    };
  }
}
