import type {
  IAutoMovieHit,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTimePlacement,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSceneNode,
  IAutoMovieStagedSetSuccess,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineAir } from "../physics/AutoMovieEngineAir";
import { AutoMovieEnginePhysicalProjectile } from "../physics/AutoMovieEnginePhysicalProjectile";
import { prepareBallisticProjectileKinematics } from "../internal/projectile-flight/prepareBallisticProjectileKinematics";
import type { IBallisticProjectileKinematics } from "../internal/projectile-flight/IBallisticProjectileKinematics";
import { resolveProjectileTangent } from "../internal/projectile-flight/resolveProjectileTangent";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { ballisticSpin } from "./internal/ballisticSpin";

const SCENE_FLIGHT: unique symbol = Symbol("staged ballistic flight");
const SCENE_HIT: unique symbol = Symbol("staged ballistic hit");
const SCENE_REBOUND: unique symbol = Symbol("staged ballistic continuation");

/**
 * A ball's flight under gravity and optional Magnus lift, joined at impact
 * keys. The kernel also finds gate crossings of parabolas, ring clearance and
 * least-speed launches, and prepares a quadratic-drag coast or a held ball's
 * release. A flight is prepared once and read at any second in any order.
 *
 * Gravity alone gives `p(t) = p0 + v0 t + g t^2 / 2`. A plane impact
 * reverses the normal velocity and scales it by restitution. Friction can
 * exchange tangential speed and spin. A FIBA size-7 ball rebounds to
 * 1,035–1,085 mm from a drop of 1,800 mm, giving a restitution of
 * 0.758–0.776 (FIBA Official Basketball Rules 2024, Equipment §2.4).
 */
export namespace AutoMovieEngineMotionBallistic {
  /** Inputs for one constant-gravity point or sphere leg. */
  export interface IFlightLegInput {
    /** The resolved launch in world metres and rates per physical second. */
    readonly projectile: IAutoMovieProjectile;

    /** Swept sphere radius in metres. Zero describes a point. */
    readonly radius: number;

    /** Finite consumer interval on the action clock. */
    readonly scope: IAutoMovieMotionInterval;

    /** Resolved release on the action clock. Defaults to the scope start. */
    readonly time?: number;

    /** Positive affine action placement. Defaults to identity. */
    readonly placement?: IAutoMovieMotionTimePlacement;

    /** Requested elapsed physical seconds. Defaults to the remaining scope. */
    readonly end?: number;
  }

  /** A sample with angular rate when the launch declares an attitude. */
  export interface IFlightLegState extends IAutoMovieProjectileState {
    /** Angular velocity in world radians per physical second. */
    readonly angularVelocity?: IAutoMovieVector3;
  }

  /** One prepared physical trajectory on the clock starting at release. */
  export interface IFlightLeg {
    /** Half-open ownership interval in leg seconds, starting at zero. */
    readonly interval: IAutoMovieMotionInterval;

    /** Places the release on the film clock, with scale one. */
    readonly placement: IAutoMovieMotionTimePlacement;

    /** Reference point at release in world metres. */
    readonly origin: Readonly<IAutoMovieVector3>;

    /** Reference-point velocity at release in world metres per second. */
    readonly velocity: Readonly<IAutoMovieVector3>;

    /** Constant acceleration in world metres per second squared. */
    readonly gravity: Readonly<IAutoMovieVector3>;

    /** Swept sphere radius in metres. */
    readonly radius: number;

    /** Read at elapsed physical seconds. Both endpoints retain their rates. */
    at(t: number): IFlightLegState;
  }

  /** The input or numerical condition preventing a leg. */
  export type FlightLegRefusal =
    | "span"
    | "extent"
    | "attitude"
    | "drag"
    | "resolution";

  /**
   * Prepare one bounded point or sphere leg under constant gravity.
   *
   * The release and scope end map to film once. The launch velocity, gravity
   * and attitude rates are already physical. A requested end above the scope
   * clips to it, including an infinite request. A release at the scope end
   * retains its initial sample. Reads strictly outside the leg hold the
   * nearest boundary pose with zero rates.
   *
   * See OpenStax University Physics, volume 1, §4.3 for translation and
   * Grassia (1998), §3 for the fixed-axis exponential map.
   */
  export function prepareFlight(
    input: IFlightLegInput,
  ):
    | IAutoMovieMotionPreparationSuccess<IFlightLeg>
    | IAutoMovieEngineRefusal<FlightLegRefusal> {
    const { projectile, radius, scope }: IFlightLegInput = input;
    const time: number = input.time ?? scope.start;
    const scale: number = input.placement?.scale ?? 1;
    const offset: number = input.placement?.offset ?? 0;
    const requested: number = input.end ?? Infinity;
    if (
      !(
        scope.start > -Infinity &&
        scope.end < Infinity &&
        scope.start <= scope.end
      )
    )
      return refuseFlight(
        "span",
        "scope.end",
        scope.end,
        "Supply a finite, ordered scope.",
      );
    if (time < scope.start || time > scope.end)
      return refuseFlight(
        "span",
        "time",
        time,
        "Place the release within the consumer scope.",
      );
    if (!(scale > 0) || requested < 0)
      return scale > 0
        ? refuseFlight(
            "span",
            "end",
            requested,
            "Supply a nonnegative leg end.",
          )
        : refuseFlight(
            "span",
            "placement.scale",
            scale,
            "Use a positive action scale.",
          );
    if (!(radius >= 0 && radius < Infinity))
      return refuseFlight(
        "extent",
        "radius",
        radius,
        "Supply a finite nonnegative radius.",
      );
    if (
      projectile.drag !== undefined &&
      projectile.drag.coefficient !== 0 &&
      projectile.drag.area !== 0 &&
      projectile.drag.density !== 0
    )
      return refuseFlight(
        "drag",
        "drag.coefficient",
        projectile.drag.coefficient,
        "Use a zero drag factor for a constant-gravity leg.",
      );

    const release: number = offset + scale * time;
    const closing: number = offset + scale * scope.end;
    if (!(release > -Infinity && closing < Infinity && closing >= release))
      return refuseFlight(
        "resolution",
        "placement.offset",
        release,
        "Place the scope on a representable film interval.",
      );
    const available: number = closing - release;
    const end: number = Math.min(requested, available);
    if (
      !(end < Infinity) ||
      (available === 0 && time < scope.end && requested > 0)
    )
      return refuseFlight(
        "resolution",
        "scope.end",
        closing,
        "Use film seconds that preserve the elapsed time through closing.",
      );

    const attitude: IAutoMovieProjectile.IAttitude | undefined =
      projectile.attitude;
    if (attitude?.kind === "velocity")
      return refuseFlight(
        "attitude",
        "attitude",
        0,
        "Use fixed or fixed-axis attitude.",
      );
    const rotation: IAutoMovieQuaternion | undefined =
      attitude === undefined
        ? undefined
        : AutoMovieEngineQuaternion.copy(
            attitude.rotation ?? AutoMovieEngineQuaternion.identity(),
          );
    const axis: IAutoMovieVector3 =
      attitude?.kind === "spin"
        ? AutoMovieEngineVector3.normalize(attitude.axis)
        : { x: 0, y: 0, z: 0 };
    const rate: number = attitude?.kind === "spin" ? attitude.rate : 0;
    if (rate !== 0 && AutoMovieEngineVector3.length(axis) === 0)
      return refuseFlight(
        "attitude",
        "attitude.axis",
        0,
        "Give a nonzero axis for a spinning leg.",
      );
    if (rate !== 0 && !(Math.abs(rate) * end < Infinity))
      return refuseFlight(
        "resolution",
        "attitude.rate",
        rate,
        "Make the total rotation representable over the leg.",
      );

    const origin: IAutoMovieVector3 = Object.freeze({ ...projectile.origin });
    const velocity: IAutoMovieVector3 = Object.freeze({
      ...projectile.velocity,
    });
    const gravity: IAutoMovieVector3 = Object.freeze({ ...projectile.gravity });
    const moved: (t: number) => IState = prepareFree(origin, velocity, gravity);
    const spun: (t: number) => IFlightLegState = prepareFlightAttitude(
      moved,
      rotation,
      axis,
      rate,
    );
    const initial: IFlightLegState = { ...spun(0), position: origin, velocity };
    const terminal: IFlightLegState = end === 0 ? initial : spun(end);
    if (
      !(AutoMovieEngineVector3.length(terminal.velocity) < Infinity) ||
      !(AutoMovieEngineVector3.length(terminal.position) < Infinity)
    )
      return refuseFlight(
        "resolution",
        "end",
        end,
        "Use a scope whose closing state is representable.",
      );
    return {
      success: true,
      value: {
        interval: Object.freeze({ start: 0, end }),
        placement: Object.freeze({ offset: release, scale: 1 }),
        origin,
        velocity,
        gravity,
        radius,
        at: (t: number): IFlightLegState => {
          if (t < 0) return copyFlightBoundary(initial, true);
          if (t === 0) return copyFlightBoundary(initial, false);
          if (t < end) return spun(t);
          return copyFlightBoundary(terminal, t > end);
        },
      },
    };
  }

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
     * Nonnegative Coulomb friction, zero when absent. Applied when the
     * flight supplies spin data and the ball has positive radius, including
     * a ball that arrives with zero angular velocity.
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

    /** Nonnegative multiplier of the displaced-air mass; defaults to 1. */
    magnus?: number;

    /** Positive seconds per halving in air, with a constant rate when absent. */
    halflife?: number;

    /** Kilograms per cubic metre; `AutoMovieEngineAir.DENSITY` when absent. */
    density?: number;
  }

  /** The inputs of a flight. */
  export interface IFlight {
    /** The ball's centre at `start`, world metres. */
    origin: IAutoMovieVector3;

    /** Its velocity at `start`, metres per second. */
    velocity: IAutoMovieVector3;

    /** Gravity, metres per second squared, such as `{ x: 0, y: -9.80665, z: 0 }`. */
    gravity: IAutoMovieVector3;

    /** The ball's radius, metres, not negative. */
    radius: number;

    /** The flight's first second; 0 when absent. */
    start?: number;

    /** The last second the flight is prepared to. */
    end: number;

    /** The planes it rebounds from; none when absent. */
    impacts?: readonly IImpactPlane[];

    /**
     * Spin and still-air Magnus lift. Force is `density * (4πr³/3) * magnus`
     * times `angular × velocity`, following MuJoCo da8449a, `mj_viscousForces`.
     * Set `magnus` to zero to retain spin and plane friction without lift.
     */
    spin?: ISpin;

    /**
     * Still-air quadratic drag. An absent or zero factor uses the existing
     * gravity and optional lift law.
     *
     * Positive drag supports passive spin and fixed visual attitude over the
     * projectile reader's first prepared chunk. A longer span needs a bounded
     * drag producer. Plane impacts and Magnus lift need a coupled trajectory.
     * Wind needs a relative-air drag producer.
     */
    drag?: IAutoMovieProjectile.IDrag;

    /**
     * Fixed visual attitude; a state carries no rotation when absent.
     *
     * The rebound reader admits `fixed` attitude. Prepare a single free leg
     * with `prepareFlight` when the attitude turns about a fixed axis.
     */
    attitude?: IAutoMovieProjectile.IAttitude;
  }

  /** A ball's state at a second. */
  export interface IState {
    /** The centre, world metres. */
    position: IAutoMovieVector3;

    /** The velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** World radians per second, present whenever the flight supplies spin. */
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
    /** Samples from `start` to `end`, with boundary states held outside. */
    at: (t: number) => IState;

    /** The rebounds in time order, the flight's keys. */
    impacts: readonly IImpact[];
  }

  /**
   * Prepare a ball flight and its plane rebounds.
   *
   * Legs without lift use exact parabolas. A leg with lift uses the engine's
   * fourth-order Runge–Kutta integrator and a cubic position curve whose rate
   * gives its velocity. The first falling sphere-plane crossing on each leg
   * is an impact key. Equal crossings favor the first listed plane, and an
   * exact impact sample has the outgoing velocity and spin. A rebound below
   * 1 mm/s along the normal continues along its tangent with its outgoing
   * spin held. Up to 256 impacts are resolved. Sampling searches the prepared
   * keys and does constant work within the selected step.
   *
   * A free in-film sports-ball leg with positive drag uses the prepared
   * projectile reader. See OpenStax University Physics, volume 1, §6.4.
   * It needs a finite positive radius and an elapsed span shorter than the
   * reader's first chunk.
   *
   * @param flight The flight.
   * @returns The prepared flight.
   * @throws {RangeError} If visual attitude is nonfixed, spin or plane friction
   *   is outside its domain, or lift cannot be prepared over a representable
   *   finite span. Positive drag additionally requires still air, no plane
   *   impacts or active lift, a positive finite radius and a span within the
   *   prepared interval.
   */
  export function prepare(flight: IFlight): IPrepared {
    const { attitude, drag, end, spin, radius }: IFlight = flight;
    const activeDrag: IAutoMovieProjectile.IDrag | undefined =
      drag !== undefined &&
      drag.coefficient !== 0 &&
      drag.area !== 0 &&
      drag.density !== 0
        ? drag
        : undefined;
    if (attitude !== undefined && attitude.kind !== "fixed")
      throw new RangeError("Ball flight requires fixed visual attitude.");
    const rotation: IAutoMovieQuaternion | undefined =
      attitude === undefined
        ? undefined
        : AutoMovieEngineQuaternion.copy(
            attitude.rotation ?? AutoMovieEngineQuaternion.identity(),
          );
    const start: number = flight.start ?? 0;
    const gravity: IAutoMovieVector3 = { ...flight.gravity };
    if (
      spin !== undefined &&
      (radius < 0 ||
        spin.mass <= 0 ||
        spin.gyration <= 0 ||
        (spin.magnus ?? 1) < 0 ||
        (spin.density ?? 0) < 0 ||
        (spin.halflife ?? Infinity) <= 0 ||
        flight.impacts?.some(
          (plane: IImpactPlane): boolean => (plane.friction ?? 0) < 0,
        ))
    )
      throw new RangeError(
        "Supply a nonnegative ball radius, Magnus multiplier, density and friction, and positive mass, gyration and spin half-life.",
      );
    const factor: number =
      spin === undefined
        ? 0
        : ballisticSpin.ballisticMagnusFactor(spin, radius);
    const halflife: number = spin?.halflife ?? Infinity;
    if (activeDrag !== undefined) {
      if (!(radius > 0 && radius < Infinity))
        throw new RangeError(
          "Ball flight with drag requires a finite positive radius.",
        );
      if (activeDrag.wind !== undefined)
        throw new RangeError("Ball flight with drag requires still air.");
      if ((flight.impacts?.length ?? 0) !== 0)
        throw new RangeError(
          "Ball flight with drag does not have prepared plane impacts.",
        );
      if (factor !== 0)
        throw new RangeError(
          "Ball flight with drag requires Magnus lift disabled.",
        );
    }
    const planes: IUnitPlane[] = (flight.impacts ?? []).map(
      (p: IImpactPlane): IUnitPlane => {
        const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          p.normal,
        );
        return {
          point: p.point,
          normal,
          fall: 0.5 * AutoMovieEngineVector3.dot(gravity, normal),
          restitution: p.restitution,
          friction: p.friction ?? 0,
        };
      },
    );
    const segments: ISegment[] = [];
    const impacts: IImpact[] = [];
    let t0: number = start;
    let p0: IAutoMovieVector3 = { ...flight.origin };
    let v0: IAutoMovieVector3 = { ...flight.velocity };
    let angular: IAutoMovieVector3 | undefined =
      spin === undefined ? undefined : { ...spin.angular };
    for (let k: number = 0; ; ++k) {
      const remaining: number = end - t0;
      const span: number = Math.max(0, remaining);
      const candidates: readonly IUnitPlane[] = k < 256 ? planes : [];
      const spinAt: ((t: number) => IAutoMovieVector3) | undefined =
        angular === undefined
          ? undefined
          : ballisticSpin.prepareBallisticSpin(angular, halflife);
      const liftRate: IAutoMovieVector3 | undefined =
        factor === 0 || angular === undefined
          ? undefined
          : AutoMovieEngineVector3.scale(angular, factor);
      const turnRate: number =
        liftRate === undefined ? 0 : AutoMovieEngineVector3.length(liftRate);
      let hit: number = Infinity;
      let which: number = -1;
      let free: (t: number) => IState;
      if (activeDrag !== undefined) {
        if (!(remaining >= 0 && remaining < Infinity))
          throw new RangeError(
            "Ball flight with drag requires a finite, ordered elapsed span.",
          );
        const dragged: IAutoMovieProjectileFlight =
          AutoMovieEnginePhysicalProjectile.dragFlight({
            origin: p0,
            velocity: v0,
            gravity,
            drag: activeDrag,
          });
        // Crossing this boundary would make the live reader integrate again.
        const preparedEnd: number =
          dragged.step * AutoMovieEnginePhysicalProjectile.DRAG_CHUNK;
        if (span >= preparedEnd)
          throw new RangeError(
            `Ball flight with drag spans ${span} s and requires less than ${preparedEnd} s to stay in the prepared interval.`,
          );
        free = withSpin(dragged.at, spinAt);
      } else if (
        span > 0 &&
        liftRate !== undefined &&
        turnRate !== 0 &&
        (AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.cross(liftRate, v0),
        ) !== 0 ||
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.cross(liftRate, gravity),
          ) !== 0)
      ) {
        const curved: ReturnType<typeof ballisticSpin.prepareMagnusLeg> = ballisticSpin.prepareMagnusLeg(
          {
            origin: p0,
            velocity: v0,
            gravity,
            liftRate,
            turnRate,
            spinAt: spinAt!,
            halflife,
            radius,
            span,
            planes: candidates,
          },
        );
        free = curved.state;
        hit = curved.hit;
        which = curved.plane;
      } else {
        free = withSpin(prepareFree(p0, v0, gravity), spinAt);
        for (const [i, plane] of candidates.entries()) {
          const approach: number = firstApproach(
            plane.fall,
            AutoMovieEngineVector3.dot(v0, plane.normal),
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(p0, plane.point),
              plane.normal,
            ) - radius,
            span,
          );
          if (approach < hit) {
            hit = approach;
            which = i;
          }
        }
      }
      segments.push({ start: t0, state: free });
      if (which < 0) break;
      const time: number = t0 + hit;
      const { position: p, velocity: v, angular: arriving }: IState = free(hit);
      const plane: IUnitPlane = planes[which]!;
      const along: number = AutoMovieEngineVector3.dot(v, plane.normal);
      const rebound: number = -along * plane.restitution;
      impacts.push({ time, plane: which });
      const bounced: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        v,
        plane.normal,
        rebound - along,
      );
      if (arriving === undefined || plane.friction === 0 || radius === 0) {
        v0 = bounced;
        angular = arriving;
      } else {
        const tangent: ReturnType<typeof resolveProjectileTangent> =
          resolveProjectileTangent(
            AutoMovieEngineVector3.addScaled(v, plane.normal, -along),
            plane.normal,
            plane.friction * (rebound - along),
            { radius, gyration: spin!.gyration, spin: arriving },
          );
        v0 = AutoMovieEngineVector3.subtract(bounced, tangent.loss);
        angular = tangent.spin;
      }
      p0 = p;
      t0 = time;
      if (rebound < 1e-3) {
        const tangent: IAutoMovieVector3 =
          angular === undefined || plane.friction === 0 || radius === 0
            ? AutoMovieEngineVector3.addScaled(v, plane.normal, -along)
            : AutoMovieEngineVector3.addScaled(v0, plane.normal, -rebound);
        segments.push({
          start: time,
          state: withSpin(
            prepareResting(p, tangent),
            angular === undefined
              ? undefined
              : ballisticSpin.prepareBallisticSpin(angular, Infinity),
          ),
        });
        break;
      }
    }
    const firstAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        segments.length,
        (index: number): number => segments[index]!.start,
      );
    return {
      impacts,
      at: (t: number): IState => {
        const held: number = Math.min(Math.max(t, start), end);
        const segment: ISegment =
          segments[Math.max(0, firstAfter(held) - 1)]!;
        const state: IState = segment.state(held - segment.start);
        return rotation === undefined
          ? state
          : { ...state, rotation: { ...rotation } };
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
   * Prepare the exact second a free flight's centre crosses a gate's plane in
   * its direction, inside the ring by at least the ball's radius: the crossing
   * of a parabola through a plane is a quadratic in time, so no frame is
   * sampled. A basketball scores going down through the hoop's plane within its
   * inner radius less the ball's (FIBA Equipment 3.4.1: a 450-459 mm ring, a
   * 238.7-245 mm ball).
   *
   * @param gravity Gravity, metres per second squared.
   * @param ball The ball's radius, metres.
   * @param ring The gate.
   * @param span The seconds after the start searched.
   * @returns The reader of the centre at the flight's start, world metres, and
   *   the velocity there, metres per second: the seconds after the start, or
   *   null when the centre does not cross the plane that way inside the ring
   *   within the span.
   */
  export function prepareGate(
    gravity: IAutoMovieVector3,
    ball: number,
    ring: IGate,
    span: number,
  ): (origin: IAutoMovieVector3, velocity: IAutoMovieVector3) => number | null {
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(ring.normal);
    // The height above the plane against its normal: the ball crosses where
    // it falls through zero, moving along +n.
    const a: number = -0.5 * AutoMovieEngineVector3.dot(gravity, n);
    const room: number = ring.radius - ball;
    return (
      origin: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
    ): number | null => {
      const b: number = -AutoMovieEngineVector3.dot(velocity, n);
      const c: number = -AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(origin, ring.centre),
        n,
      );
      const motion: IBallisticProjectileKinematics =
        prepareBallisticProjectileKinematics({
          origin,
          velocity,
          gravity,
        });
      for (const t of quadraticRoots(a, b, c).sort(
        (x: number, y: number): number => x - y,
      )) {
        if (!(t >= 0 && t <= span)) continue;
        if (!(AutoMovieEngineVector3.dot(motion.velocity(t), n) > 0)) continue;
        const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          motion.position(t),
          ring.centre,
        );
        const height: number = AutoMovieEngineVector3.dot(off, n);
        const radial: number = Math.hypot(
          off.x - n.x * height,
          off.y - n.y * height,
          off.z - n.z * height,
        );
        if (radial <= room) return t;
      }
      return null;
    };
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
   * Prepare the signed distance from a point to a torus's surface, negative
   * inside: `sqrt((rho - R)^2 + h^2) - r`, `rho` the point's distance from the
   * axis and `h` its height along it, the exact torus distance (Inigo Quilez,
   * "distance functions", `sdTorus`, MIT). A ball clears a rim where this
   * is at least its radius.
   *
   * @param torus The torus.
   * @returns The reader of a point, world metres: metres.
   */
  export function prepareTorusDistance(
    torus: ITorus,
  ): (point: IAutoMovieVector3) => number {
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(torus.axis);
    return (point: IAutoMovieVector3): number => {
      const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        point,
        torus.centre,
      );
      const h: number = AutoMovieEngineVector3.dot(off, n);
      const rho: number = Math.hypot(
        off.x - n.x * h,
        off.y - n.y * h,
        off.z - n.z * h,
      );
      return Math.hypot(rho - torus.major, h) - torus.minor;
    };
  }

  /** A launch: its velocity and the seconds to the target. */
  export interface ILaunch {
    /** The launch velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** The seconds of flight to the target. */
    time: number;
  }

  /**
   * Prepare the least-speed launch that carries a point onto a target under
   * gravity: at horizontal distance `d` and rise `h` against gravity of magnitude `g`,
   * the least speed is `v^2 = g (h + sqrt(d^2 + h^2))`, launched at `tan
   * theta = v^2 / (g d)` above the horizontal, the angle halfway between the
   * vertical and the line to the target (the classical minimum-speed
   * trajectory, e.g. Halliday, Resnick and Walker, Fundamentals of Physics,
   * ch. 4). A target straight above or below is reached by a vertical launch.
   *
   * @param gravity Gravity, metres per second squared, nonzero.
   * @returns The reader of the launch point and the target, world metres: the
   *   launch, or null where the target is the launch point.
   */
  export function prepareLeastSpeed(
    gravity: IAutoMovieVector3,
  ): (from: IAutoMovieVector3, to: IAutoMovieVector3) => ILaunch | null {
    const g: number = AutoMovieEngineVector3.length(gravity);
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(gravity, -1 / g);
    return (from: IAutoMovieVector3, to: IAutoMovieVector3): ILaunch | null => {
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        to,
        from,
      );
      const h: number = AutoMovieEngineVector3.dot(delta, up);
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        delta,
        up,
        -h,
      );
      const d: number = AutoMovieEngineVector3.length(across);
      if (d === 0 && h === 0) return null;
      if (d === 0) {
        // Straight up: the least speed just reaches it; straight down: a drop.
        if (h <= 0)
          return {
            velocity: { x: 0, y: 0, z: 0 },
            time: Math.sqrt((-2 * h) / g),
          };
        const speed: number = Math.sqrt(2 * g * h);
        return {
          velocity: AutoMovieEngineVector3.scale(up, speed),
          time: speed / g,
        };
      }
      const squared: number = g * (h + Math.hypot(d, h));
      const speed: number = Math.sqrt(squared);
      const theta: number = Math.atan2(squared, g * d);
      const forward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        across,
        1 / d,
      );
      const horizontal: number = speed * Math.cos(theta);
      return {
        velocity: AutoMovieEngineVector3.addScaled(
          AutoMovieEngineVector3.scale(forward, horizontal),
          up,
          speed * Math.sin(theta),
        ),
        time: d / horizontal,
      };
    };
  }

  /**
   * Prepare a coast against quadratic drag along its own line, `dv/dt = -k
   * v^2`, in closed form: `v(t) = v0 / (1 + k v0 t)` and `x(t) = ln(1 + k v0 t)
   * / k`, the travel of a swimmer's glide or a ball through air without gravity
   * (separation of variables; e.g. Taylor, Classical Mechanics, 2.4).
   *
   * @param speed The starting speed, metres per second, not negative.
   * @param k The drag factor, per metre, not negative; 0 coasts on.
   * @returns The reader of the seconds since the start, not negative: the speed
   *   and the distance travelled, metres.
   */
  export function prepareDragCoast(
    speed: number,
    k: number,
  ): (t: number) => ICoast {
    if (k === 0) return (t: number): ICoast => ({ speed, distance: speed * t });
    const rate: number = k * speed;
    return (t: number): ICoast => {
      const spread: number = 1 + rate * t;
      return { speed: speed / spread, distance: Math.log(spread) / k };
    };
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

  /** Fixed-speed launch data with an unbound target callback. */
  export interface IAim {
    /** The launch point, world metres. */
    origin: IAutoMovieVector3;

    /** The target's place by seconds of flight, world metres. */
    target: (t: number) => IAutoMovieVector3;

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
  export type AimRefusal = "speed" | "range" | "lead" | "target";

  /** Props and launch rates for one loose sphere in a staged set. */
  export interface ISceneFlightInput {
    readonly staged: IAutoMovieStagedSetSuccess;
    readonly models: readonly IAutoMovieModel[];
    readonly prop: string;
    readonly colliders: readonly string[];
    readonly velocity: IAutoMovieVector3;
    readonly gravity: IAutoMovieVector3;
    /** Film seconds covered by this launch. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** A launch bound to its placed prop, collider set and film interval. */
  export interface ISceneFlight {
    readonly [SCENE_FLIGHT]: true;
    readonly interval: Readonly<IAutoMovieMotionInterval>;
  }

  /** World-space contact witnessed on one bound flight's launch clock. */
  export interface ISceneHit extends IAutoMovieHit {
    readonly [SCENE_HIT]: true;
    readonly time: number;
    readonly point: Readonly<IAutoMovieVector3>;
    readonly collider: string;
    readonly normal: Readonly<IAutoMovieVector3>;
  }

  /** A continuation produced from a bound flight and contact. */
  export interface ISceneRebound {
    readonly [SCENE_REBOUND]: true;
    readonly kind: IAutoMovieProjectileContinue.ISegment["kind"];
    /** Start on the film clock, in seconds. */
    readonly start: number;
  }

  interface IStagedRound {
    readonly centre: IAutoMovieVector3;
    readonly radius: number;
    readonly collider: IAutoMovieProjectileFirstContact.ICollider;
  }

  interface ISceneFlightData {
    readonly projectile: IAutoMovieProjectile;
    readonly radius: number;
    readonly duration: number;
    readonly colliders: ReadonlyMap<string, IStagedRound>;
  }

  interface ISceneHitData {
    readonly flight: ISceneFlight;
    readonly projectile: IAutoMovieProjectile;
    readonly duration: number;
  }

  const sceneFlights: WeakMap<ISceneFlight, ISceneFlightData> = new WeakMap();
  const sceneHits: WeakMap<IAutoMovieHit, ISceneHitData> = new WeakMap();
  const sceneRebounds: WeakMap<
    ISceneRebound | IAutoMovieProjectileContinue.ISegment,
    (t: number) => IAutoMovieProjectileState
  > = new WeakMap();

  /**
   * Bind a loose staged sphere and the fixed round props it may contact.
   *
   * Each participant names an unmounted node and a matching model with one
   * unarticulated root sphere or capsule primitive. The launch uses that
   * sphere's displayed centre. Radius and pose come from the same staged set.
   *
   * @throws {TypeError} If a participant lacks the required staged geometry.
   * @throws {RangeError} If the film interval is invalid.
   */
  export function prepareSceneFlight(input: ISceneFlightInput): ISceneFlight {
    const { interval }: ISceneFlightInput = input;
    const duration: number = interval.end - interval.start;
    if (!(duration > 0 && duration < Infinity))
      throw new RangeError("Ball flight requires a finite forward film interval.");
    const lookup: IStagedRoundLookup = prepareStagedRoundLookup(input);
    const launch: IStagedRoundShape = stagedRound(lookup, input.prop, true);
    const colliders: Map<string, IStagedRound> = new Map();
    for (const id of input.colliders) {
      if (id === input.prop || colliders.has(id))
        throw new TypeError("Ball flight requires distinct staged collider ids.");
      const { shape, pose }: IStagedRoundShape = stagedRound(lookup, id, false);
      colliders.set(id, {
        centre: pose.position,
        radius: shape.radius,
        collider: AutoMovieEnginePhysicalProjectile.shapeCollider(
          id,
          shape,
          pose,
        ),
      });
    }
    const drag: IAutoMovieProjectile.IDrag | undefined =
      launch.model.body?.drag === undefined
        ? undefined
        : { ...launch.model.body.drag, mass: launch.model.body.mass };
    const flight: ISceneFlight = Object.freeze<ISceneFlight>({
      [SCENE_FLIGHT]: true,
      interval: Object.freeze({ ...interval }),
    });
    sceneFlights.set(flight, {
      projectile: {
        origin: launch.pose.position,
        velocity: { ...input.velocity },
        gravity: { ...input.gravity },
        attitude: { kind: "fixed", rotation: launch.pose.rotation },
        ...(drag === undefined ? {} : { drag }),
      },
      radius: launch.shape.radius,
      duration,
      colliders,
    });
    return flight;
  }

  /**
   * Solve a fixed-speed launch to the centre of a staged round prop.
   *
   * The existing fixed-target solver selects the requested arc inside the
   * launch's film span. A nonpositive speed is refused first. An unbound
   * target callback is refused without reading it.
   */
  export function aim(
    flight: ISceneFlight,
    target: string,
    speed: number,
    arc?: IAim["arc"],
  ): IAimResult;
  export function aim(input: IAim): IAimResult;
  export function aim(
    input: IAim | ISceneFlight,
    target?: string,
    launchSpeed?: number,
    arc?: IAim["arc"],
  ): IAimResult {
    const speed: number = launchSpeed ?? (input as IAim).speed;
    if (speed <= 0)
      return refuseAim("speed", speed, "Supply a positive launch speed.");
    const bound: ISceneFlight = input as ISceneFlight;
    const data: ISceneFlightData | undefined = sceneFlights.get(bound);
    const round: IStagedRound | undefined =
      target === undefined ? undefined : data?.colliders.get(target);
    if (data === undefined || round === undefined)
      return refuseAim(
        "target",
        0,
        "Bind an in-film sports-ball or loose-prop launch and a bounded scene target before solving.",
      );
    if (speed === Infinity)
      return refuseAim("speed", speed, "Supply a finite launch speed.");
    if (data.projectile.drag !== undefined)
      return refuseAim(
        "lead",
        0,
        "Use a drag-free launch for a fixed-speed aim.",
      );
    const solved: ILaunch | null =
      AutoMovieEngineAir.prepareSolveBallisticLaunch(
        data.projectile.origin,
        speed,
        data.projectile.gravity,
        arc,
      )(round.centre);
    return solved !== null && solved.time <= data.duration
      ? { success: true, value: solved }
      : refuseAim(
          "range",
          speed,
          "Place the target within the range of the launch and its film interval.",
        );
  }

  /** A fixed-speed answer or a typed reason the launch is unavailable. */
  export type IAimResult =
    | IAutoMovieMotionPreparationSuccess<ILaunch>
    | IAutoMovieEngineRefusal<AimRefusal>;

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
   * Find the first witness against one fixed round prop on the launch clock.
   *
   * Drag-free flight uses the projectile's round contact path. Use contact for
   * a drag sweep. A plain shape and pose lack a scene collider binding.
   */
  export function touch(
    flight: ISceneFlight,
    collider: string,
    span: IAutoMovieProjectileFirstContact.ISpan,
  ): ISceneHit | null;
  export function touch(input: ITouch): number | null;
  export function touch(
    input: ITouch | ISceneFlight,
    id?: string,
    span?: IAutoMovieProjectileFirstContact.ISpan,
  ): ISceneHit | number | null {
    const flight: ISceneFlight = input as ISceneFlight;
    const data: ISceneFlightData | undefined = sceneFlights.get(flight);
    const round: IStagedRound | undefined =
      id === undefined ? undefined : data?.colliders.get(id);
    if (data === undefined || round === undefined || span === undefined)
      throw new TypeError("Ball touch requires a scene-bound prop collider.");
    if (data.projectile.drag !== undefined)
      throw new RangeError(
        "Ball touch requires drag-free flight. Use contact for a drag sweep.",
      );
    return firstSceneContact(
      flight,
      data,
      [round.collider],
      span,
      round.radius,
    );
  }

  /**
   * Find the first witness among colliders from this bound staged flight.
   *
   * A plain launch and geometry callbacks lack scene bindings and are refused
   * before reading any callback. The search retains any prepared incoming drag.
   */
  export function contact(
    flight: ISceneFlight,
    colliders: readonly string[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: Pick<IAutoMovieProjectileFirstContact.IOptions, "thickness">,
  ): ISceneHit | null;
  export function contact(
    projectile: IAutoMovieProjectile,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): IAutoMovieHit | null;
  export function contact(
    input: IAutoMovieProjectile | ISceneFlight,
    colliders: readonly (string | IAutoMovieProjectileFirstContact.ICollider)[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: Pick<IAutoMovieProjectileFirstContact.IOptions, "thickness">,
  ): ISceneHit | null {
    const flight: ISceneFlight = input as ISceneFlight;
    const data: ISceneFlightData | undefined = sceneFlights.get(flight);
    if (data === undefined)
      throw new TypeError(
        "Ball contact requires a scene-bound prop flight and colliders.",
      );
    const selected: IAutoMovieProjectileFirstContact.ICollider[] = colliders.map(
      (id): IAutoMovieProjectileFirstContact.ICollider => {
        const round: IStagedRound | undefined = data.colliders.get(id as string);
        if (round === undefined)
          throw new TypeError("Ball contact requires colliders bound to this flight.");
        return round.collider;
      },
    );
    if (new Set(selected).size !== selected.length)
      throw new TypeError("Ball contact requires distinct collider ids.");
    return firstSceneContact(flight, data, selected, span, options.thickness);
  }

  /**
   * Continue the bound launch from its verified contact with a fixed prop.
   *
   * @throws {TypeError} The hit carries no originating flight and collider
   *   binding.
   */
  export function rebound(
    flight: ISceneFlight,
    hit: ISceneHit,
    outcome: IAutoMovieProjectileContinue.IOutcome,
  ): ISceneRebound;
  export function rebound(
    projectile: IAutoMovieProjectile,
    hit: IAutoMovieHit,
    outcome: IAutoMovieProjectileContinue.IOutcome,
  ): IAutoMovieProjectileContinue.ISegment;
  export function rebound(
    input: IAutoMovieProjectile | ISceneFlight,
    hit: IAutoMovieHit,
    outcome: IAutoMovieProjectileContinue.IOutcome,
  ): ISceneRebound | IAutoMovieProjectileContinue.ISegment {
    const flight: ISceneFlight = input as ISceneFlight;
    const data: ISceneHitData | undefined = sceneHits.get(hit);
    if (data === undefined || data.flight !== flight)
      throw new TypeError("Ball rebound requires a scene-bound contact witness.");
    const placed: IAutoMovieProjectileContinue.IOutcome =
      outcome.kind === "bounce"
        ? { ...outcome, surface: { x: 0, y: 0, z: 0 } }
        : outcome;
    const segment: IAutoMovieProjectileContinue.ISegment =
      AutoMovieEnginePhysicalProjectile.prepareContinueFlight(
        data.projectile,
        placed,
      )(hit);
    const { start }: Readonly<IAutoMovieMotionInterval> = flight.interval;
    const { duration }: ISceneHitData = data;
    const reboundStart: number = start + segment.start;
    const reader: (t: number) => IAutoMovieProjectileState =
      AutoMovieEnginePhysicalProjectile.prepareContinued(segment, duration);
    const result: ISceneRebound = Object.freeze<ISceneRebound>({
      [SCENE_REBOUND]: true,
      kind: segment.kind,
      start: reboundStart,
    });
    sceneRebounds.set(result, (t): IAutoMovieProjectileState => {
      const second: number =
        t <= reboundStart ? segment.start : Math.min(duration, t - start);
      const state: IAutoMovieProjectileState = reader(second);
      return {
        position: { ...state.position },
        velocity: { ...state.velocity },
        ...(state.rotation === undefined ? {} : { rotation: { ...state.rotation } }),
      };
    });
    return result;
  }

  /**
   * Read a bound continuation on the film clock, holding its endpoint outside
   * the owned span.
   *
   * @throws {TypeError} The segment carries no originating contact binding.
   */
  export function prepareReboundAt(
    segment: ISceneRebound | IAutoMovieProjectileContinue.ISegment,
  ): (t: number) => IAutoMovieProjectileState {
    const read: ((t: number) => IAutoMovieProjectileState) | undefined =
      sceneRebounds.get(segment);
    if (read === undefined)
      throw new TypeError(
        "Ball rebound sampling requires a scene-bound continuation.",
      );
    return read;
  }

  interface IStagedRoundShape {
    readonly model: IAutoMovieModel;
    readonly shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule;
    readonly pose: IAutoMovieRigidTransform;
  }

  interface IStagedRoundLookup {
    node(id: string): IAutoMovieSceneNode | undefined;
    model(id: string | undefined): IAutoMovieModel | undefined;
    mounted(id: string): boolean;
  }

  /** Reuse each staging inventory when binding more than the launch prop. */
  function prepareStagedRoundLookup(input: ISceneFlightInput): IStagedRoundLookup {
    const shared: boolean = input.colliders.length !== 0;
    let mounted: ReadonlySet<string> | undefined;
    return {
      node: prepareUniqueRoundLookup(input.staged.scene.nodes, shared),
      model: prepareUniqueRoundLookup(input.models, shared),
      mounted: (id: string): boolean => {
        if (!shared) return input.staged.mounts.some((mount) => mount.node === id);
        mounted ??= new Set(input.staged.mounts.map((mount) => mount.node));
        return mounted.has(id);
      },
    };
  }

  /** A repeated ID is ambiguous even when both entries are the same object. */
  function prepareUniqueRoundLookup<Value extends { readonly id: string }>(
    values: readonly Value[],
    shared: boolean,
  ): (id: string | undefined) => Value | undefined {
    if (!shared)
      return (id: string | undefined): Value | undefined => {
      const matches: Value[] = values.filter((value) => value.id === id);
      return matches.length === 1 ? matches[0] : undefined;
    };
    const byId: Map<string, Value | null> = new Map();
    values.forEach((value: Value): void => {
      const id: string = value.id;
      byId.set(id, byId.has(id) ? null : value);
    });
    return (id: string | undefined): Value | undefined =>
      id === undefined ? undefined : (byId.get(id) ?? undefined);
  }

  function stagedRound(
    lookup: IStagedRoundLookup,
    id: string,
    launching: boolean,
  ): IStagedRoundShape {
    const node: IAutoMovieSceneNode | undefined = lookup.node(id);
    const model: IAutoMovieModel | undefined = lookup.model(node?.model);
    const part: IAutoMovieModelPart | undefined =
      model?.parts.length === 1 ? model.parts[0] : undefined;
    if (
      node === undefined ||
      node.motion !== null ||
      node.pose !== null ||
      lookup.mounted(id) ||
      model?.skeleton !== null ||
      model.entity !== undefined ||
      part?.geometry.type !== "primitive" ||
      part.attachedBone !== null ||
      part.transform !== null ||
      !(part.geometry.shape.type === "sphere" ||
        (!launching && part.geometry.shape.type === "capsule"))
    )
      throw new TypeError(`Ball flight requires a staged round prop for ${id}.`);
    const transform: IAutoMovieTransform = node.transform;
    const scale: number = transform.scale.x;
    const primitive = part.geometry.shape;
    const radius: number = scale * primitive.radius;
    const halfLength: number =
      primitive.type === "capsule" ? scale * (primitive.height / 2) : 0;
    if (
      !(scale === transform.scale.y &&
        scale === transform.scale.z &&
        radius > 0 &&
        radius < Infinity &&
        halfLength >= 0 &&
        halfLength < Infinity)
    )
      throw new RangeError(`Ball flight requires a finite uniform round prop scale for ${id}.`);
    const base = {
      id,
      material: part.material ?? "default",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      radius,
    };
    return {
      model,
      shape:
        primitive.type === "sphere"
          ? { ...base, kind: "sphere" }
          : { ...base, kind: "capsule", halfLength },
      pose: {
        position: { ...transform.translation },
        rotation: { ...transform.rotation },
      },
    };
  }

  function refuseAim(
    type: AimRefusal,
    value: number,
    fix: string,
  ): IAutoMovieEngineRefusal<AimRefusal> {
    return { success: false, type, axis: type, value, feasible: null, fix };
  }

  function firstSceneContact(
    flight: ISceneFlight,
    data: ISceneFlightData,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    thickness: number,
  ): ISceneHit | null {
    if (!(span.start >= 0 && span.end <= data.duration))
      throw new RangeError("Ball contact requires a search on the bound leg.");
    const { hit, projectile }: AutoMovieEnginePhysicalProjectile.IFlightContact =
      AutoMovieEnginePhysicalProjectile.firstContactFlight(
        data.projectile,
        colliders,
        span,
        { thickness, radius: data.radius },
      );
    if (hit === null || hit.normal === undefined || hit.collider === undefined)
      return null;
    const witnessed: ISceneHit = Object.freeze<ISceneHit>({
      [SCENE_HIT]: true,
      time: hit.time,
      point: Object.freeze({ ...hit.point }),
      normal: Object.freeze({ ...hit.normal }),
      collider: hit.collider,
    });
    sceneHits.set(witnessed, { flight, projectile, duration: data.duration });
    return witnessed;
  }

  /** A plane with a unit normal and half of gravity's share along it. */
  interface IUnitPlane {
    point: IAutoMovieVector3;
    normal: IAutoMovieVector3;
    fall: number;
    restitution: number;
    friction: number;
  }

  /** A free or supported leg, with its state by elapsed seconds. */
  interface ISegment {
    start: number;
    state: (t: number) => IState;
  }

  /** Add the physical spin channel only when the launch supplies it. */
  function withSpin(
    translation: (t: number) => IState,
    spinAt: ((t: number) => IAutoMovieVector3) | undefined,
  ): (t: number) => IState {
    if (spinAt === undefined) return translation;
    return (t: number): IState => ({ ...translation(t), angular: spinAt(t) });
  }

  function refuseFlight(
    type: FlightLegRefusal,
    axis: string,
    value: number,
    fix: string,
  ): IAutoMovieEngineRefusal<FlightLegRefusal> {
    return { success: false, type, axis, value, feasible: null, fix };
  }

  /** Keep attitude setup outside the flight's time reader. */
  function prepareFlightAttitude(
    moved: (t: number) => IState,
    rotation: IAutoMovieQuaternion | undefined,
    axis: IAutoMovieVector3,
    rate: number,
  ): (t: number) => IFlightLegState {
    if (rotation === undefined) return moved;
    if (rate === 0)
      return (t: number): IFlightLegState => ({
        ...moved(t),
        rotation: { ...rotation },
        angularVelocity: { x: 0, y: 0, z: 0 },
      });
    // Bullet d3afe761, btTransformUtil.h, uses the Grassia exponential.
    // Here the authored axis is body-local, so the increment follows q0.
    const turned: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    const angularVelocity: IAutoMovieVector3 =
      AutoMovieEngineQuaternion.rotateVector(
        rotation,
        AutoMovieEngineVector3.scale(axis, rate * (Math.PI / 180)),
      );
    return (t: number): IFlightLegState => ({
      ...moved(t),
      rotation:
        t === 0
          ? { ...rotation }
          : AutoMovieEngineQuaternion.multiply(rotation, turned(rate * t)),
      angularVelocity: { ...angularVelocity },
    });
  }

  /** Return an owned sample of a prepared boundary state. */
  function copyFlightBoundary(
    state: IFlightLegState,
    hold: boolean,
  ): IFlightLegState {
    return {
      position: { ...state.position },
      velocity: hold ? { x: 0, y: 0, z: 0 } : { ...state.velocity },
      ...(state.rotation === undefined
        ? {}
        : { rotation: { ...state.rotation } }),
      ...(state.angularVelocity === undefined
        ? {}
        : {
            angularVelocity: hold
              ? { x: 0, y: 0, z: 0 }
              : { ...state.angularVelocity },
          }),
    };
  }

  /*
   * A free flight on the air kernel's constant-gravity trajectory.
   */
  function prepareFree(
    p: IAutoMovieVector3,
    v: IAutoMovieVector3,
    g: IAutoMovieVector3,
  ): (t: number) => IState {
    return AutoMovieEngineAir.prepareProjectile({
      origin: p,
      velocity: v,
      gravity: g,
    });
  }

  /*
   * A resting slide's state by the seconds since its start.
   */
  function prepareResting(
    p: IAutoMovieVector3,
    v: IAutoMovieVector3,
  ): (t: number) => IState {
    return (t: number): IState => ({
      position: AutoMovieEngineVector3.addScaled(p, v, t),
      velocity: AutoMovieEngineVector3.copy(v),
    });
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
