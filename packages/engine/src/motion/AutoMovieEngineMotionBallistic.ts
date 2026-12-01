import type {
  IAutoMovieHit,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * A ball's flight in closed form: parabolas under gravity joined at impact
 * keys, the exact second it crosses a gate's plane, its clearance from a
 * ring, the least-speed launch onto a target, a coast against quadratic drag
 * and a held ball's release. Nothing is integrated or scanned: each read is a
 * polynomial, a root or a logarithm, so a flight is prepared once and read at
 * any second in any order.
 *
 * The mechanics are Newtonian: free flight `p(t) = p0 + v0 t + g t^2 / 2`; an
 * impact on a plane reverses the rate along its normal scaled by the
 * restitution and keeps the rate along it (no tangential loss), the impact
 * law of a ball on a hard court; a FIBA size-7 ball rebounds with a
 * restitution of 0.758 to 0.776 (FIBA Official Basketball Rules 2024, Basketball
 * Equipment, 2.4: dropped from 1,800 mm it rebounds to 1,035 to 1,085 mm).
 */
export namespace AutoMovieEngineMotionBallistic {
  /** A plane a ball rebounds from. */
  export interface IImpactPlane {
    /** A point of the plane, world metres. */
    point: IAutoMovieVector3;

    /** Its outward normal, any nonzero length. */
    normal: IAutoMovieVector3;

    /**
     * The share of the rate along the normal kept on rebound, 0 to 1: 0
     * stops it there, 1 rebounds losslessly.
     */
    restitution: number;

    /**
     * Coulomb friction against a spinning ball's sliding contact; none when
     * absent.
     *
     * @todo Not implemented: an impact that gives it keeps its spin.
     */
    friction?: number;
  }

  /** A ball's spin and the lift the air gives it. */
  export interface ISpin {
    /** The angular velocity at the start, world radians per second. */
    angular: IAutoMovieVector3;

    /** The ball's mass, kilograms, positive. */
    mass: number;

    /** Its moment of inertia over mass times radius squared, positive. */
    gyration: number;

    /** The Magnus coefficient, not negative; 1 when absent. */
    magnus?: number;

    /** Seconds the spin takes to halve in air; it keeps its spin when absent. */
    halflife?: number;

    /** Kilograms per cubic metre; `AutoMovieEngineAir.DENSITY` when absent. */
    density?: number;
  }

  /** The inputs of a flight. */
  export interface IFlight {
    /** The ball's centre at `from`, world metres. */
    origin: IAutoMovieVector3;

    /** Its velocity at `from`, metres per second. */
    velocity: IAutoMovieVector3;

    /** Gravity, metres per second squared, such as `{ x: 0, y: -9.80665, z: 0 }`. */
    gravity: IAutoMovieVector3;

    /** The ball's radius, metres, not negative. */
    radius: number;

    /** The flight's first second; 0 when absent. */
    from?: number;

    /** The last second the flight is prepared to. */
    to: number;

    /** The planes it rebounds from; none when absent. */
    impacts?: readonly IImpactPlane[];

    /**
     * Spin and Magnus lift (MuJoCo da8449a, `src/engine/engine_passive.c`,
     * `mj_viscousForces`, Apache-2.0); none when absent.
     *
     * @todo Not implemented: a flight that gives it throws.
     */
    spin?: ISpin;

    /**
     * Quadratic air drag; none when absent.
     *
     * @todo Not implemented: a flight that gives it throws.
     */
    drag?: IAutoMovieProjectile.IDrag;

    /**
     * How the body turns in flight; a state carries no rotation when absent.
     *
     * @todo Not implemented: a flight that gives it throws.
     */
    attitude?: IAutoMovieProjectile.IAttitude;
  }

  /** A ball's state at a second. */
  export interface IState {
    /** The centre, world metres. */
    position: IAutoMovieVector3;

    /** The velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** The angular velocity, world radians per second, when the flight spins. */
    angular?: IAutoMovieVector3;

    /** The rotation, body to world, when the flight states an attitude. */
    rotation?: IAutoMovieQuaternion;
  }

  /** One rebound: its second and the plane it met. */
  export interface IImpact {
    /** Seconds. */
    time: number;

    /** The plane's index in the flight's `impacts`. */
    plane: number;
  }

  /** A prepared flight. */
  export interface IPrepared {
    /** The state at a second: the first segment's before it, held after `to`. */
    at: (time: number) => IState;

    /** The rebounds in time order, the flight's keys. */
    impacts: readonly IImpact[];
  }

  /**
   * Prepare a flight: from its start, the earliest plane the ball's surface
   * meets while approaching it is an impact key, where the rate along that
   * plane's normal turns over scaled by the restitution, and the next
   * parabola starts. A ball whose rebound rate falls under a millimetre per
   * second rests on the plane from there. At most 256 impacts are kept.
   *
   * @param flight The flight.
   * @returns The prepared flight.
   */
  export function prepare(flight: IFlight): IPrepared {
    if (
      flight.spin !== undefined ||
      flight.drag !== undefined ||
      flight.attitude !== undefined
    )
      return pendingKernel("AutoMovieEngineMotionBallistic.prepare", [flight]);
    const from: number = flight.from ?? 0;
    const planes: IUnitPlane[] = (flight.impacts ?? []).map(
      (p: IImpactPlane): IUnitPlane => ({
        point: p.point,
        normal: AutoMovieEngineVector3.normalize(p.normal),
        restitution: p.restitution,
      }),
    );
    const segments: ISegment[] = [];
    const impacts: IImpact[] = [];
    let t0: number = from;
    let p0: IAutoMovieVector3 = flight.origin;
    let v0: IAutoMovieVector3 = flight.velocity;
    let resting: boolean = false;
    for (let k: number = 0; k < 256 && t0 < flight.to && !resting; ++k) {
      let hit: number = Infinity;
      let which: number = -1;
      planes.forEach((plane: IUnitPlane, i: number): void => {
        const a: number = 0.5 * AutoMovieEngineVector3.dot(flight.gravity, plane.normal);
        const b: number = AutoMovieEngineVector3.dot(v0, plane.normal);
        const c: number =
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(p0, plane.point),
            plane.normal,
          ) - flight.radius;
        const at: number = firstApproach(a, b, c, flight.to - t0);
        if (at < hit) {
          hit = at;
          which = i;
        }
      });
      segments.push({ from: t0, origin: p0, velocity: v0, resting: false });
      if (which < 0) break;
      const t: number = t0 + hit;
      const p: IAutoMovieVector3 = parabola(p0, v0, flight.gravity, hit);
      const v: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        v0,
        flight.gravity,
        hit,
      );
      const plane: IUnitPlane = planes[which]!;
      const along: number = AutoMovieEngineVector3.dot(v, plane.normal);
      const rebound: number = -along * plane.restitution;
      impacts.push({ time: t, plane: which });
      v0 = AutoMovieEngineVector3.addScaled(v, plane.normal, rebound - along);
      p0 = p;
      t0 = t;
      if (rebound < 1e-3) {
        resting = true;
        segments.push({
          from: t,
          origin: p,
          velocity: AutoMovieEngineVector3.addScaled(v, plane.normal, -along),
          resting: true,
        });
      }
    }
    return {
      impacts,
      at: (time: number): IState => {
        const t: number = Math.min(Math.max(time, from), flight.to);
        let s: ISegment = segments[0]!;
        for (const segment of segments)
          if (segment.from <= t) s = segment;
          else break;
        const dt: number = t - s.from;
        if (s.resting)
          return {
            position: AutoMovieEngineVector3.addScaled(s.origin, s.velocity, dt),
            velocity: s.velocity,
          };
        return {
          position: parabola(s.origin, s.velocity, flight.gravity, dt),
          velocity: AutoMovieEngineVector3.addScaled(s.velocity, flight.gravity, dt),
        };
      },
    };
  }

  /** A gate: a ring a ball passes through, such as a basketball hoop. */
  export interface IGate {
    /** The ring's centre, world metres. */
    centre: IAutoMovieVector3;

    /** The ring plane's normal, pointing the way the ball must cross it. */
    normal: IAutoMovieVector3;

    /** The ring's inner radius, metres. */
    radius: number;
  }

  /**
   * The exact second a free flight's centre crosses a gate's plane in its
   * direction, inside the ring by at least the ball's radius: the crossing of
   * a parabola through a plane is a quadratic in time, so no frame is sampled.
   * A basketball scores going down through the hoop's plane within its inner
   * radius less the ball's (FIBA Equipment 3.4.1: a 450-459 mm ring, a
   * 238.7-245 mm ball).
   *
   * @param origin The centre at the flight's start, world metres.
   * @param velocity The velocity there, metres per second.
   * @param gravity Gravity, metres per second squared.
   * @param ball The ball's radius, metres.
   * @param ring The gate.
   * @param span The seconds after the start searched.
   * @returns The seconds after the start, or null when the centre does not
   *   cross the plane that way inside the ring within the span.
   */
  export function gate(
    origin: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
    gravity: IAutoMovieVector3,
    ball: number,
    ring: IGate,
    span: number,
  ): number | null {
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(ring.normal);
    // The height above the plane against its normal: the ball crosses where
    // it falls through zero, moving along +n.
    const a: number = -0.5 * AutoMovieEngineVector3.dot(gravity, n);
    const b: number = -AutoMovieEngineVector3.dot(velocity, n);
    const c: number = -AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(origin, ring.centre),
      n,
    );
    for (const t of quadraticRoots(a, b, c).sort(
      (x: number, y: number): number => x - y,
    )) {
      if (!(t >= 0 && t <= span)) continue;
      const v: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(velocity, gravity, t);
      if (!(AutoMovieEngineVector3.dot(v, n) > 0)) continue;
      const p: IAutoMovieVector3 = parabola(origin, velocity, gravity, t);
      const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, ring.centre);
      const radial: number = Math.hypot(
        off.x - n.x * AutoMovieEngineVector3.dot(off, n),
        off.y - n.y * AutoMovieEngineVector3.dot(off, n),
        off.z - n.z * AutoMovieEngineVector3.dot(off, n),
      );
      if (radial <= ring.radius - ball) return t;
    }
    return null;
  }

  /** A torus: a ring of round section, such as a hoop's rim. */
  export interface ITorus {
    /** The centre, world metres. */
    centre: IAutoMovieVector3;

    /** The axis through the centre, square to the ring, any nonzero length. */
    axis: IAutoMovieVector3;

    /** The ring's radius to its section's centre, metres. */
    major: number;

    /** The section's radius, metres. */
    minor: number;
  }

  /**
   * The signed distance from a point to a torus's surface, negative inside:
   * `sqrt((rho - R)^2 + h^2) - r`, `rho` the point's distance from the axis
   * and `h` its height along it, the exact torus distance (Inigo Quilez,
   * "distance functions", `sdTorus`, MIT). A ball clears a rim where this
   * is at least its radius.
   *
   * @param point The point, world metres.
   * @param torus The torus.
   * @returns Metres.
   */
  export function torusDistance(point: IAutoMovieVector3, torus: ITorus): number {
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(torus.axis);
    const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(point, torus.centre);
    const h: number = AutoMovieEngineVector3.dot(off, n);
    const rho: number = Math.hypot(off.x - n.x * h, off.y - n.y * h, off.z - n.z * h);
    return Math.hypot(rho - torus.major, h) - torus.minor;
  }

  /** A launch: its velocity and the seconds to the target. */
  export interface ILaunch {
    /** The launch velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** The seconds of flight to the target. */
    time: number;
  }

  /**
   * The least-speed launch that carries a point onto a target under gravity:
   * at horizontal distance `d` and rise `h` against gravity of magnitude `g`,
   * the least speed is `v^2 = g (h + sqrt(d^2 + h^2))`, launched at `tan
   * theta = v^2 / (g d)` above the horizontal, the angle halfway between the
   * vertical and the line to the target (the classical minimum-speed
   * trajectory, e.g. Halliday, Resnick and Walker, Fundamentals of Physics,
   * ch. 4). A target straight above or below is reached by a vertical launch.
   *
   * @param from The launch point, world metres.
   * @param to The target, world metres.
   * @param gravity Gravity, metres per second squared, nonzero.
   * @returns The launch, or null where the target is the launch point.
   */
  export function leastSpeed(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    gravity: IAutoMovieVector3,
  ): ILaunch | null {
    const g: number = AutoMovieEngineVector3.length(gravity);
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(gravity, -1 / g);
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
    const h: number = AutoMovieEngineVector3.dot(delta, up);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(delta, up, -h);
    const d: number = AutoMovieEngineVector3.length(across);
    if (d === 0 && h === 0) return null;
    if (d === 0) {
      // Straight up: the least speed just reaches it; straight down: a drop.
      if (h <= 0) return { velocity: { x: 0, y: 0, z: 0 }, time: Math.sqrt((-2 * h) / g) };
      const speed: number = Math.sqrt(2 * g * h);
      return { velocity: AutoMovieEngineVector3.scale(up, speed), time: speed / g };
    }
    const squared: number = g * (h + Math.hypot(d, h));
    const speed: number = Math.sqrt(squared);
    const theta: number = Math.atan2(squared, g * d);
    const forward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(across, 1 / d);
    const horizontal: number = speed * Math.cos(theta);
    return {
      velocity: AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.scale(forward, horizontal),
        up,
        speed * Math.sin(theta),
      ),
      time: d / horizontal,
    };
  }

  /**
   * A coast against quadratic drag along its own line, `dv/dt = -k v^2`, in
   * closed form: `v(t) = v0 / (1 + k v0 t)` and `x(t) = ln(1 + k v0 t) / k`,
   * the travel of a swimmer's glide or a ball through air without gravity
   * (separation of variables; e.g. Taylor, Classical Mechanics, 2.4).
   *
   * @param speed The starting speed, metres per second, not negative.
   * @param k The drag factor, per metre, not negative; 0 coasts on.
   * @param time Seconds since the start, not negative.
   * @returns The speed and the distance travelled, metres.
   */
  export function dragCoast(
    speed: number,
    k: number,
    time: number,
  ): ICoast {
    if (k === 0) return { speed, distance: speed * time };
    const u: number = 1 + k * speed * time;
    return { speed: speed / u, distance: Math.log(u) / k };
  }

  /** A coast's state after some seconds. */
  export interface ICoast {
    /** The speed, metres per second. */
    speed: number;

    /** The distance travelled, metres. */
    distance: number;
  }

  /**
   * A held ball's state at release: its centre is the holder's point plus the
   * held offset, and its velocity the holder's velocity plus its angular
   * velocity crossed with that offset, `v + w x r`, a point of the holder's
   * rigid frame (the rigid-body velocity field).
   *
   * @param holder The holder's point, world metres, such as a palm.
   * @param velocity The holder's velocity there, metres per second.
   * @param angular The holder's angular velocity, radians per second.
   * @param offset The ball's centre from the holder's point, world metres.
   * @returns The ball's state at release.
   */
  export function release(
    holder: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
    angular: IAutoMovieVector3,
    offset: IAutoMovieVector3,
  ): IState {
    return {
      position: AutoMovieEngineVector3.add(holder, offset),
      velocity: AutoMovieEngineVector3.add(
        velocity,
        AutoMovieEngineVector3.cross(angular, offset),
      ),
    };
  }

  /** A launch onto a target at a stated speed. */
  export interface IAim {
    /** The launch point, world metres. */
    origin: IAutoMovieVector3;

    /** The target's place by seconds of flight, world metres. */
    target: (seconds: number) => IAutoMovieVector3;

    /** The launch speed, metres per second, positive. */
    speed: number;

    /** Gravity, metres per second squared. */
    gravity: IAutoMovieVector3;

    /** The flatter or the higher of the two arcs; `direct` when absent. */
    arc?: "direct" | "high";

    /** Quadratic air drag; none when absent. */
    drag?: IAutoMovieProjectile.IDrag;
  }

  /** Why an aim is refused. */
  export type AimRefusal = "speed" | "range" | "lead";

  /**
   * Aims a throw or a shot of a stated speed so it meets a still or moving
   * target.
   *
   * Use it when the speed is given. For the gentlest throw that reaches use
   * `leastSpeed`.
   *
   * Skill and seed change nothing here.
   *
   * Follows the range equation in closed form, and bullet3 d3afe76, zlib, where
   * `drag` is given.
   *
   * @param aim The launch and the target.
   * @returns The launch, or a refusal: `speed` (axis `speed`) not positive:
   *   give one that is; `range` (axis `speed`) short of the target: use one in
   *   `feasible`; `lead` (axis `target`) faster than the shot: speed up the
   *   shot.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function aim(
    aim: IAim,
  ): IAutoMovieEnginePrepared<ILaunch> | IAutoMovieEngineRefusal<AimRefusal> {
    return pendingKernel("AutoMovieEngineMotionBallistic.aim", [aim]);
  }

  /** A free flight that may touch a round shape. */
  export interface ITouch {
    /** The ball's centre at the start, world metres. */
    origin: IAutoMovieVector3;

    /** Its velocity there, metres per second. */
    velocity: IAutoMovieVector3;

    /** Gravity, metres per second squared. */
    gravity: IAutoMovieVector3;

    /** The ball's radius, metres, not negative. */
    radius: number;

    /** The shape, in `pose`. */
    shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule;

    /** The shape's parent frame at the start, world metres. */
    pose: IAutoMovieRigidTransform;

    /** The shape's velocity, metres per second; still when absent. */
    drift?: IAutoMovieVector3;

    /** The seconds searched. */
    span: number;
  }

  /**
   * Reads when a ball in free flight first touches a sphere or a capsule, such
   * as a head, a forearm or a bat.
   *
   * Use it for one round shape. For several shapes, drag or a tail use
   * `contact`. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows bullet3 d3afe76,
   * `src/BulletCollision/NarrowPhaseCollision/btContinuousConvexCollision.cpp`,
   * zlib, with the contact as the least root of a quartic.
   *
   * @param touch The flight and the shape.
   * @returns Seconds after the start, 0 when they touch there, or null for none
   *   within the span.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function touch(touch: ITouch): number | null {
    return pendingKernel("AutoMovieEngineMotionBallistic.touch", [touch]);
  }

  /**
   * Reads a flight's first contact with any of several colliders: when, where,
   * its normal and which one.
   *
   * Use it for a thrown or shot thing, with a radius or a tail such as an
   * arrow's. For one sphere or capsule use `touch`.
   *
   * Skill and seed change nothing here.
   *
   * Follows bullet3 d3afe76,
   * `src/BulletCollision/NarrowPhaseCollision/btContinuousConvexCollision.cpp`,
   * zlib.
   *
   * @param projectile The flight.
   * @param colliders What it may meet, their ids unique.
   * @param span The seconds searched, from its launch.
   * @param options Its radius, tail and the thinnest collider.
   * @returns The contact, or null for none.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function contact(
    projectile: IAutoMovieProjectile,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): IAutoMovieHit | null {
    return pendingKernel("AutoMovieEngineMotionBallistic.contact", [
      projectile,
      colliders,
      span,
      options,
    ]);
  }

  /**
   * Continues a flight after a contact: it sticks, bounces, rolls or passes
   * through, as the caller chose.
   *
   * Use it with the hit `contact` gave. For bounces on planes alone give them
   * to `prepare`. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows Brach 1991, Mechanical Impact Dynamics, chapter 4, for the impact,
   * and Cross 2002, Am. J. Phys. 70:1093, for a ball's spin.
   *
   * @param projectile The flight that made contact.
   * @param hit Its contact, with the surface's normal.
   * @param outcome What happens.
   * @returns The stretch that follows, on the launch's clock.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function rebound(
    projectile: IAutoMovieProjectile,
    hit: IAutoMovieHit,
    outcome: IAutoMovieProjectileContinue.IOutcome,
  ): IAutoMovieProjectileContinue.ISegment {
    return pendingKernel("AutoMovieEngineMotionBallistic.rebound", [
      projectile,
      hit,
      outcome,
    ]);
  }

  /**
   * Reads a rebound's place and velocity at a second. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows Newton's free flight and a roll's constant deceleration.
   *
   * @param segment The stretch `rebound` gave.
   * @param seconds Seconds since the launch, at or after the stretch's start.
   * @returns The state, world metres and metres per second.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function reboundAt(
    segment: IAutoMovieProjectileContinue.ISegment,
    seconds: number,
  ): IAutoMovieProjectileState {
    return pendingKernel("AutoMovieEngineMotionBallistic.reboundAt", [
      segment,
      seconds,
    ]);
  }

  /*
   * A plane with a unit normal.
   */
  interface IUnitPlane {
    point: IAutoMovieVector3;
    normal: IAutoMovieVector3;
    restitution: number;
  }

  /*
   * One parabola of a flight, or the rest after it.
   */
  interface ISegment {
    from: number;
    origin: IAutoMovieVector3;
    velocity: IAutoMovieVector3;
    resting: boolean;
  }

  /*
   * A free flight's centre after `t` seconds.
   */
  function parabola(
    p: IAutoMovieVector3,
    v: IAutoMovieVector3,
    g: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(p, v, t),
      g,
      0.5 * t * t,
    );
  }

  /*
   * The least `t` in (0, span] where `a t^2 + b t + c` reaches zero while
   * falling (the ball approaching the plane); Infinity where there is none.
   */
  function firstApproach(a: number, b: number, c: number, span: number): number {
    let least: number = Infinity;
    for (const t of quadraticRoots(a, b, c))
      if (t > 1e-12 && t <= span && 2 * a * t + b < 0 && t < least) least = t;
    return least;
  }

  /*
   * The real roots of `a t^2 + b t + c`, by the cancellation-free formula.
   */
  function quadraticRoots(a: number, b: number, c: number): number[] {
    if (a === 0) return b === 0 ? [] : [-c / b];
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant < 0) return [];
    const q: number = -(b + (b >= 0 ? 1 : -1) * Math.sqrt(discriminant)) / 2;
    return q === 0 ? [0] : [q / a, c / q];
  }
}
