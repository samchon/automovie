import type {
  IAutoMovieMotionInterval,
  IAutoMovieProjectileFirstContact,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieHit,
  IAutoMovieProjectileState,
  IAutoMovieProjectileFlight,
  IAutoMovieVector3,
  IAutoMoviePhysicalShape,
  IAutoMovieSphere,
} from "@automovie/interface";

import { createProjectilePlaneCollider } from "../internal/projectile-contact/createProjectilePlaneCollider";
import { createProjectileShapeCollider } from "../internal/projectile-contact/createProjectileShapeCollider";
import { findFirstProjectileContact } from "../internal/projectile-contact/findFirstProjectileContact";
import { findFirstProjectileContactFlight } from "../internal/projectile-contact/findFirstProjectileContactFlight";
import { findFirstProjectilePlaneContact } from "../internal/projectile-contact/findFirstProjectilePlaneContact";
import { findProjectileSphereHit } from "../internal/projectile-contact/findProjectileSphereHit";
import { intersectProjectileSegmentSphere } from "../internal/projectile-contact/intersectProjectileSegmentSphere";
import { prepareProjectileContactSpeed } from "../internal/projectile-contact/prepareProjectileContactSpeed";
import { prepareProjectileContactStep } from "../internal/projectile-contact/prepareProjectileContactStep";
import { prepareContinuedProjectile } from "../internal/projectile-flight/prepareContinuedProjectile";
import { prepareProjectileContinue } from "../internal/projectile-flight/prepareProjectileContinue";
import { prepareProjectileDragFlight } from "../internal/projectile-flight/prepareProjectileDragFlight";
import { PROJECTILE_DRAG_INTEGRATION } from "../internal/projectile-flight/PROJECTILE_DRAG_INTEGRATION";
import type { AutoMovieEngineMotionBallistic } from "../motion/AutoMovieEngineMotionBallistic";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/** Samples projectile flight and resolves its continuation and contacts. */
export namespace AutoMovieEnginePhysicalProjectile {
  /** Search window and initial episode on the physical leg clock. */
  export interface IPlaneContactOptions {
    /** Half-open search in elapsed physical seconds. Infinity clips to the leg. */
    readonly window: IAutoMovieMotionInterval;

    /** Also own the requested finite closing instant. */
    readonly includeEnd?: true;

    /** Input slot of an already resolved touch at the window start. */
    readonly departing?: number;
  }

  /** First contact in input order when exact times tie. */
  export interface IPlaneContact {
    /** Classification of the first contact. */
    readonly type: "overlap" | "touch" | "entry" | "tangent";

    /** Witness second on the physical leg clock. */
    readonly time: number;

    /** Closed enclosure of the mathematical contact second. */
    readonly bracket: IAutoMovieMotionInterval;

    /** Input collider slot. */
    readonly collider: number;

    /** Identifier from the selected collider. */
    readonly id: string;

    /** Nearest position on the plane and its world outward unit normal. */
    readonly witness: IAutoMovieProjectileFirstContact.INearest;

    /** Physical leg sample at the witness second. */
    readonly before: AutoMovieEngineMotionBallistic.IFlightLegState;
  }

  /** The input constraint or proof preventing a fixed-plane result. */
  export type PlaneContactRefusal =
    | "span"
    | "shape"
    | "departure"
    | "resolution";

  /**
   * Find the first contact of a prepared point or sphere with fixed planes.
   *
   * Pass colliders from {@link planeCollider}. Project the trajectory onto
   * each stored unit normal and solve its signed gap. The query reports initial overlap
   * or touch and retains isolated representable tangencies. An opening
   * departure at an already resolved touch suppresses just that episode.
   * A `resolution` refusal means the first witness or its order is unproved.
   * A successful null means the owned window has no fresh contact.
   */
  export function firstPlaneContact(
    flight: AutoMovieEngineMotionBallistic.IFlightLeg,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    options: IPlaneContactOptions,
  ):
    | IAutoMovieMotionPreparationSuccess<IPlaneContact | null>
    | IAutoMovieEngineRefusal<PlaneContactRefusal> {
    return findFirstProjectilePlaneContact(flight, colliders, options);
  }

  /**
   * What a projectile does after a contact, by the outcome the caller decided:
   *
   * - `stick`: it stops at the contact, its point carried `depth` on along its
   *   velocity into the struck body, and rests there;
   * - `bounce`: it leaves on a new flight from the contact, its velocity relative
   *   to the struck surface (`surface`, at rest when absent) split on the
   *   normal: the normal part reversed and scaled by the restitution, and the
   *   sliding of the contact point reduced by Coulomb friction's impulse,
   *   `min(mu (1 + e) |v_n|, J*)`, where `J*` is the impulse that stops the
   *   sliding (the rigid-body impact model of Brach, Mechanical Impact
   *   Dynamics, 1991, ch. 4, with its critical impulse ratio). A particle
   *   slides at its tangential velocity and `J* = |v_t|`. A `ball` of radius
   *   `r` and gyration `k` slides at `v_t - r (w x n)` for its spin `w`, and
   *   its spin takes up part of the impulse, so `J* = |s| k / (1 + k)`: a ball
   *   arriving without spin on a gripping bounce keeps `1 / (1 + k)` of its
   *   tangential speed, 3/5 for a thin shell (Cross 2002, Am J Phys 70:1093),
   *   and leaves turning at `w + J (n x s^) / (k r)`, the spin the next bounce
   *   reads; when `roll` is given and the rebound would rise less than the
   *   body's radius above the surface under gravity pressing toward the
   *   surface, it rolls instead;
   * - `roll`: it rolls along the surface with its velocity's tangential part,
   *   slowed at the rolling-resistance coefficient times the gravity pressing
   *   it on the surface, `a = c max(0, -g_n)`, to rest at `v^2 / (2 a)`;
   * - `pass`: it continues through on the same flight, losing a share of its
   *   speed.
   *
   * Every coefficient is the caller's: the engine names no projectile.
   * Restitution and the lost-speed share are finite values in [0, 1]; friction,
   * rolling resistance and embedding depth remain finite and nonnegative.
   * Gravity's pull along a tilted surface is not modelled in a roll, so a roll
   * on a slope keeps the deceleration of a level one (stated, not hidden). An
   * explicit roll with outward normal gravity is rejected: an unbound surface
   * cannot hold that body against gravity. Neutral normal gravity permits a
   * zero-resistance roll; it does not turn a bounce into one.
   *
   * @param projectile The flight that made contact.
   * @param outcome What happens.
   * @returns A reader of the segment that follows a contact, with the surface's
   *   normal, timed from the original flight's launch.
   * @throws {RangeError} When the hit has no normal, a coefficient is negative,
   *   restitution or speed loss exceeds one, or an explicit roll would need a
   *   surface to pull against outward gravity.
   */
  export function prepareContinueFlight(
    projectile: IAutoMovieProjectile,
    outcome: IAutoMovieProjectileContinue.IOutcome,
  ): (hit: IAutoMovieHit) => IAutoMovieProjectileContinue.ISegment {
    return prepareProjectileContinue(projectile, outcome);
  }

  /**
   * Prepare a segment for its centre and velocity at any second: a flight read
   * from its own time zero, a roll's constant deceleration to rest, a rest's
   * place, with its flight, its roll's direction and speed or its rest solved
   * once here.
   *
   * @param segment The segment.
   * @param through Last second on the original launch clock to retain in a
   *   bounded drag continuation, when known.
   * @returns The state at a second since the original launch, at or after
   *   `from`.
   */
  export function prepareContinued(
    segment: IAutoMovieProjectileContinue.ISegment,
    through?: number,
  ): (t: number) => IAutoMovieProjectileState {
    return prepareContinuedProjectile(segment, through);
  }

  /**
   * A projectile's flight under gravity and quadratic drag, read by time:
   * `dx/dt = v`, `dv/dt = gravity - k |vRel| vRel`, where `vRel` is velocity
   * relative to the prescribed wind and `k = rho Cd A / (2 m)`. It uses
   * the engine's fixed-step integrator
   * (`integrateMotionTrajectory`, classical Runge-Kutta read by cubic Hermite)
   * from the launch.
   *
   * The step is chosen once per flight by step doubling (Press et al.,
   * Numerical Recipes, 3rd ed., 2007, sec. 17.2): from the integrator's own
   * default step, the step is halved until one step and two half steps from the
   * launch differ, divided by 15 (the fourth-order method's `2^4 - 1`), by no
   * more than `TOLERANCE` metres per second of the step, so the error over a
   * still-air flight of `T` seconds stays near `TOLERANCE T`. The probe starts
   * at launch with the speed the flight can reach at most: a body faster than its
   * terminal speed `sqrt(|g| / k)` only slows, one slower only approaches it,
   * so the speed never exceeds the larger of the two, where the drag's
   * acceleration is largest. With zero drag and nonzero gravity the global
   * speed bound is Infinity; the finite launch speed suffices for the step
   * probe because acceleration is constant. With wind, the probe uses the
   * launch's air-relative speed, and the integration samples the field on its
   * fixed mesh. The halving stops at the 52 bits of a double's mantissa.
   *
   * The flight is integrated in chunks of `DRAG_CHUNK` steps, each started
   * from the previous chunk's end. With `through`, preparation retains dense
   * output through the chunk containing that second, and subsequent reads
   * select the stored interval by time. Omitting `through` retains the launch
   * chunk and permits reads at any finite second. Reads in any order give the
   * same values. Times before launch read the launch state. Projectile data
   * must remain unchanged while its reader is used.
   *
   * @param projectile A projectile with drag.
   * @param through Last prepared second since launch, when known. A negative
   *   horizon prepares the launch only.
   * @returns The flight's reader.
   * @throws {RangeError} When launch vectors, speed/gravity norms, drag
   *   coefficients or their derived positive-drag bound are invalid or
   *   unrepresentable, or when the horizon is unbounded. Reader methods also
   *   reject an unbounded time or a time beyond an explicit horizon.
   */
  export function dragFlight(
    projectile: IAutoMovieProjectile,
    through?: number,
  ): IAutoMovieProjectileFlight {
    return prepareProjectileDragFlight(projectile, through);
  }

  /**
   * The error a flight may gather per second, metres: a tenth of the millimetre
   * within which a flight's arrival is accepted (an arrow's arrival
   * within 1 ms and 1 mm), so a flight of up to ten seconds stays inside it.
   */
  export const DRAG_TOLERANCE: number =
    PROJECTILE_DRAG_INTEGRATION.tolerance;

  /**
   * Integration steps per chunk. A finite reader keeps the chunks through its
   * horizon; a reader with no horizon keeps its first chunk.
   */
  export const DRAG_CHUNK: number =
    PROJECTILE_DRAG_INTEGRATION.chunk;

  /**
   * A projectile's first contact with any of several colliders over a span of
   * its flight: when, where on the struck surface, the surface's outward normal
   * there, and which collider.
   *
   * The projectile is a sphere about its flight's point, or a capsule from that
   * point to a tail fixed in its body (an arrow from its point back to its
   * nock), turned by its attitude. The sweep is the engine's one contact
   * resolver (`resolveContactEvents`) with the projectile as its single weapon
   * and each collider as a body measured by its own nearest-point reading, so
   * the scan, root refinement and the tie rule are the resolver's. Its step is
   * chosen from the flight so that the projectile moves less than `thickness`
   * in one step: `thickness` over the largest speed any point of the projectile
   * reaches in the span, which is the larger end speed for a drag-free flight
   * (the squared speed is convex in time), including an explicit zero drag
   * factor. Positive drag in still air uses the flight's finite global bound.
   * With wind, the scan bounds the prepared Hermite speed over its finite
   * span. A spinning tail adds its turning speed. A collider thinner than
   * `thickness` can be crossed within one step, as in the contact resolver. The
   * point and the normal are the struck collider's nearest-point reading
   * against the projectile at the contact second. The scan reads only signed
   * separation and can defer the surface witness when the collider supplies an
   * equivalent scalar reader.
   *
   * A drag-free point or sphere against fixed planes, spheres and capsules
   * uses quadratic or quartic roots without a scan. A fixed-attitude tail
   * additionally admits the same query against fixed planes and spheres.
   * Every collider must have such a fixed representation; otherwise the
   * entire search retains the ordinary sweep.
   *
   * Initial touch or penetration is reported by default. After resolving that
   * episode, `departing` names its collider. A fixed plane can then classify
   * departure for a sphere or fixed-attitude tail from the normal motion of
   * this flight, deferring only that pair until actual positive clearance or
   * proving no fresh entry in the span. Later reentry and other colliders keep
   * the original scan. A convex shape in a fixed frame certifies the same
   * departure by its supporting plane at the contact, behind which it lies
   * whole, and a continuously bounded finite convex shape for a drag-free ball.
   * Rotating tails and opaque colliders retain initial reporting unless their
   * physical model supplies a certificate.
   *
   * @param projectile The flight.
   * @param colliders What it may meet;
   *   `AutoMovieEnginePhysicalProjectile.planeCollider` and
   *   `AutoMovieEnginePhysicalProjectile.shapeCollider` build the common ones.
   * @param span Seconds since launch the search covers.
   * @param options The projectile's radius and tail, thinnest collider and
   *   optional already-resolved initial collider.
   * @returns The first contact, or null when the flight meets nothing in the
   *   span.
   * @throws {RangeError} When the span is not forward, thickness is not
   *   positive, radius is negative, a tail lacks an attitude, or a departure
   *   certificate is invalid. A sweep with wind-driven drag and no global
   *   speed bound requires a finite end.
   */
  export function firstContact(
    projectile: IAutoMovieProjectile,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): IAutoMovieHit | null {
    return findFirstProjectileContact(
      projectile,
      colliders,
      span,
      options,
    );
  }

  /** A contact result with the flight used to find it. */
  export interface IFlightContact {
    /** The first contact in the search span, if any. */
    readonly hit: IAutoMovieHit | null;

    /** The projectile with prepared drag output through the resolved leg. */
    readonly projectile: IAutoMovieProjectile;
  }

  /**
   * Find first contact and retain drag output for playback of the same leg.
   *
   * A finite search with colliders retains built-in drag chunks through the
   * hit, or through the span end when clear. Reads within this prefix use
   * only its stored Hermite intervals. Later reads can integrate from the last
   * retained chunk without changing the reader. A supplied flight from another
   * implementation is used as given.
   *
   * @param projectile The launch state.
   * @param colliders Colliders to sweep against.
   * @param span The search span, seconds since launch.
   * @param options The swept shape and contact settings.
   * @returns The same hit as `firstContact` and the projectile for playback.
   */
  export function firstContactFlight(
    projectile: IAutoMovieProjectile,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): IFlightContact {
    return findFirstProjectileContactFlight(
      projectile,
      colliders,
      span,
      options,
    );
  }

  /**
   * The sweep's step: `thickness` over the largest speed any point of the
   * projectile reaches in the span, so it moves less than the thinnest collider
   * in one step. A drag-free flight's squared speed is convex in time, so its
   * two endpoint speeds bound the span. Positive drag uses the still-air
   * global bound or the prepared Hermite interval bounds with wind, and a
   * spinning tail adds its turning speed. A step longer than
   * the span, an infinite one where the thickness outruns any speed, is the
   * span itself. A collider's departure certificate reads the same step as the
   * scan's next grid second.
   *
   * @param projectile The flight.
   * @param options The projectile's tail and the thinnest collider.
   * @returns A reader of the step, seconds, by the seconds since launch the
   *   search covers.
   */
  export function prepareContactStep(
    projectile: IAutoMovieProjectile,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): (span: IAutoMovieProjectileFirstContact.ISpan) => number {
    return prepareProjectileContactStep(projectile, options);
  }

  /**
   * Bound the projectile's movement speed between two seconds since launch.
   * A drag-free flight uses the greater endpoint speed, and a still-air drag
   * flight uses its global bound. A flight with wind-driven drag uses the
   * bounds of its prepared Hermite segments over the finite span. A spinning
   * tail adds its turning speed.
   *
   * @param projectile The flight.
   * @param options The projectile's tail.
   * @returns A reader of the bound, metres per second, by the seconds since
   *   launch.
   * @throws {RangeError} When a wind-driven span has an unbounded end.
   */
  export function prepareContactSpeed(
    projectile: IAutoMovieProjectile,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): (span: IAutoMovieProjectileFirstContact.ISpan) => number {
    return prepareProjectileContactSpeed(projectile, options);
  }

  /**
   * A fixed plane, solid on the side its normal points away from: the ground.
   *
   * @param id The collider's id.
   * @param point A point of the plane, world metres.
   * @param normal Its outward normal, non-zero.
   * @returns The collider.
   */
  export function planeCollider(
    id: string,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): IAutoMovieProjectileFirstContact.ICollider {
    return createProjectilePlaneCollider(id, point, normal);
  }

  /**
   * An admitted convex collider placed by a fixed frame or by a reading on the
   * supplied flight clock. A fixed frame certifies an explicitly resolved
   * departure by the shape's supporting plane at the contact
   * (`projectilePlaneDeparture` with that plane's normal): the shape lies
   * behind the plane, so a projectile that leaves the plane cannot enter it
   * before the plane's witness. A continuous pose can certify one for a
   * positive-radius sphere on a drag-free flight. The proof only reaches an
   * observed positive clearance for this pair. An opaque reader, or missing
   * continuous bounds, preserves initial contact.
   *
   * @param id The collider's id.
   * @param shape The shape, in its parent's frame.
   * @param pose A fixed parent pose, an opaque pose reader or a continuously
   *   bounded pose path in launch seconds.
   * @returns The collider.
   */
  export function shapeCollider(
    id: string,
    shape: IAutoMoviePhysicalShape,
    pose: IAutoMovieProjectileFirstContact.IShapePoseInput,
  ): IAutoMovieProjectileFirstContact.ICollider {
    return createProjectileShapeCollider(id, shape, pose);
  }

  /**
   * March a {@link IAutoMovieProjectile} over `[0, tMax]` in `steps` straight
   * segments and return the first time/point its path enters `sphere`, or
   * `null` if it never does within the window. Sampling the arc as segments
   * keeps the test exact per segment (the projectile is smooth, so a modest
   * `steps` resolves the contact time closely).
   */
  export function sphereHit(
    projectile: IAutoMovieProjectile,
    sphere: IAutoMovieSphere,
    tMax: number,
    steps: number = 120,
  ): IAutoMovieHit | null {
    return findProjectileSphereHit(
      projectile,
      sphere,
      tMax,
      steps,
    );
  }

  /**
   * First intersection of the segment `a→b` with a sphere, as the parameter `s
   * ∈ [0, 1]` where contact begins (`a + s·(b−a)`), or `null` if the segment
   * never touches the sphere. If `a` already lies inside, returns `0`.
   *
   * Solves `|a + s·d − c|² = r²` (a quadratic in `s`) and returns the entry
   * root that falls within the segment. A degenerate segment (`a == b`) reduces
   * to a point-in-sphere test.
   */
  export function segmentSphere(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    radius: number,
  ): number | null {
    return intersectProjectileSegmentSphere(
      a,
      b,
      c,
      radius,
    );
  }
}
