import {
  IAutoMovieHit,
  IAutoMoviePhysicalShape,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
  IAutoMovieSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ProjectileContinueImplementation } from "./internal/ProjectileContinueImplementation";
import { ProjectileDragFlightImplementation } from "./internal/ProjectileDragFlightImplementation";
import { AutoMovieEngineAir } from "./AutoMovieEngineAir";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import type { IAutoMovieResolveContactEvents } from "@automovie/interface";
import { AutoMovieEngineCompositionContact } from "../composition/AutoMovieEngineCompositionContact";
import { projectilePlaneDeparture } from "./internal/projectilePlaneDeparture";
import type { IAutoMovieProjectileFirstContactShapePose } from "@automovie/interface";
import type { IAutoMovieProjectileFirstContactContinuousPose } from "@automovie/interface";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type { IAutoMovieProjectileFirstContactCertifiedShapePose } from "@automovie/interface";
import { projectileShapeDeparture } from "./internal/projectileShapeDeparture";
import { physicalShapeQueryImplementation } from "./internal/physicalShapeQueryImplementation";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { IAutoMoviePhysicalShapeNearest } from "@automovie/interface";

/** Samples projectile flight and resolves its continuation and contacts. */
export namespace AutoMovieEnginePhysicalProjectile {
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
   * @param hit Its contact, with the surface's normal.
   * @param outcome What happens.
   * @returns The segment that follows, timed from the original flight's launch.
   * @throws {RangeError} When the hit has no normal, a coefficient is negative,
   *   restitution or speed loss exceeds one, or an explicit roll would need a
   *   surface to pull against outward gravity.
   */
  export function continueFlight(
    projectile: IAutoMovieProjectile,
    hit: IAutoMovieHit,
    outcome: IAutoMovieProjectileContinue.IOutcome,
  ): IAutoMovieProjectileContinue.ISegment {
    return ProjectileContinueImplementation.projectileContinue(
      projectile,
      hit,
      outcome,
    );
  }

  /**
   * A segment's centre and velocity at a second since the original launch: a
   * flight read from its own time zero, a roll's constant deceleration to rest,
   * a rest's place.
   *
   * @param segment The segment.
   * @param seconds Seconds since the original launch, at or after `from`.
   * @returns The state.
   */
  export function continuedAt(
    segment: IAutoMovieProjectileContinue.ISegment,
    seconds: number,
  ): IAutoMovieProjectileState {
    return prepareContinued(segment)(seconds);
  }

  /**
   * Prepare a segment for reading at any second: `continuedAt` of it, with its
   * flight, its roll's direction and speed or its rest solved once here.
   *
   * @param segment The segment.
   * @returns The state at a second since the original launch, at or after
   *   `from`.
   */
  export function prepareContinued(
    segment: IAutoMovieProjectileContinue.ISegment,
  ): (seconds: number) => IAutoMovieProjectileState {
    switch (segment.kind) {
      case "flight": {
        const at: (seconds: number) => IAutoMovieProjectileState =
          AutoMovieEngineAir.prepareProjectile(segment.projectile);
        return (seconds: number): IAutoMovieProjectileState =>
          at(seconds - segment.from);
      }
      case "roll": {
        const speed: number = AutoMovieEngineVector3.length(segment.velocity);
        const along: IAutoMovieVector3 =
          speed > 0
            ? AutoMovieEngineVector3.scale(segment.velocity, 1 / speed)
            : segment.velocity;
        return (seconds: number): IAutoMovieProjectileState => {
          const t: number = Math.min(seconds, segment.until) - segment.from;
          const moving: number = Math.max(0, speed - segment.deceleration * t);
          return {
            position: AutoMovieEngineVector3.add(
              segment.origin,
              AutoMovieEngineVector3.scale(
                along,
                speed * t - 0.5 * segment.deceleration * t * t,
              ),
            ),
            velocity: AutoMovieEngineVector3.scale(along, moving),
            ...(segment.rotation === undefined
              ? {}
              : { rotation: segment.rotation }),
          };
        };
      }
      case "rest":
        return (): IAutoMovieProjectileState => ({
          position: segment.position,
          velocity: { x: 0, y: 0, z: 0 },
          ...(segment.rotation === undefined
            ? {}
            : { rotation: segment.rotation }),
        });
    }
  }

  /**
   * A projectile's flight under gravity and quadratic drag, read by time:
   * `dx/dt = v`, `dv/dt = gravity - k |v| v` with `k = rho Cd A / (2 m)`,
   * solved by the engine's one fixed-step integrator
   * (`integrateMotionTrajectory`, classical Runge-Kutta read by cubic Hermite)
   * from the launch.
   *
   * The step is chosen once per flight by step doubling (Press et al.,
   * Numerical Recipes, 3rd ed., 2007, sec. 17.2): from the integrator's own
   * default step, the step is halved until one step and two half steps from the
   * launch differ, divided by 15 (the fourth-order method's `2^4 - 1`), by no
   * more than `TOLERANCE` metres per second of the step, so the error over a
   * flight of `T` seconds stays near `TOLERANCE T`. The probe starts at the
   * launch with the speed the flight can reach at most: a body faster than its
   * terminal speed `sqrt(|g| / k)` only slows, one slower only approaches it,
   * so the speed never exceeds the larger of the two, where the drag's
   * acceleration is largest. With zero drag and nonzero gravity the global
   * speed bound is Infinity; the finite launch speed suffices for the step
   * probe because acceleration is constant. The halving stops at the 52 bits of
   * a double's mantissa, past which a step cannot shrink.
   *
   * The flight is integrated in chunks of `CHUNK` steps, each started from the
   * previous chunk's end, so a read far along the flight integrates only up to
   * its chunk, and every chunk depends on the launch alone: reads in any order
   * give the same values. Times before launch read the launch state; an
   * unbounded request throws before any chunks are allocated. Projectile data
   * must remain unchanged while its reader is used.
   *
   * @param projectile A projectile with drag.
   * @returns The flight's reader.
   * @throws {RangeError} When launch vectors, speed/gravity norms, drag
   *   coefficients or their derived positive-drag bound are invalid or
   *   unrepresentable; reader methods also reject an unbounded time.
   */
  export function dragFlight(
    projectile: IAutoMovieProjectile,
  ): IAutoMovieProjectileFlight {
    return ProjectileDragFlightImplementation.projectileDragFlight(projectile);
  }

  /**
   * The error a flight may gather per second, metres: a tenth of the millimetre
   * within which a flight's arrival is accepted (an arrow's arrival
   * within 1 ms and 1 mm), so a flight of up to ten seconds stays inside it.
   */
  export const DRAG_TOLERANCE: number =
    ProjectileDragFlightImplementation.DRAG_TOLERANCE;

  /**
   * Steps per chunk: a memory bound no flight reads, about a thousand knots of
   * six numbers per chunk.
   */
  export const DRAG_CHUNK: number =
    ProjectileDragFlightImplementation.DRAG_CHUNK;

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
   * factor; positive drag uses the flight's finite global bound
   * (`AutoMovieEnginePhysicalProjectile.dragFlight.fastest`), plus a spinning
   * tail's turning speed. A collider thinner than `thickness` can be crossed
   * within one step: the stated blind spot, as the resolver states its own. The
   * point and the normal are the struck collider's nearest-point reading
   * against the projectile at the contact second. The scan reads only signed
   * separation and can defer the surface witness when the collider supplies an
   * equivalent scalar reader.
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
   *   certificate is invalid.
   */
  export function firstContact(
    projectile: IAutoMovieProjectile,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): IAutoMovieHit | null {
    /*
     * A projectile's first contact with any of several colliders over a span of its
     * flight: when, where on the struck surface, the surface's outward normal
     * there, and which collider.
     *
     * The projectile is a sphere about its flight's point, or a capsule from that
     * point to a tail fixed in its body (an arrow from its point back to its nock),
     * turned by its attitude. The sweep is the engine's one contact resolver
     * (`resolveContactEvents`) with the projectile as its single weapon
     * and each collider as a body measured by its own nearest-point reading, so the
     * scan, root refinement and the tie rule are the resolver's. Its step is chosen
     * from the flight so that the projectile moves less than `thickness` in one
     * step: `thickness` over the largest speed any point of the projectile reaches
     * in the span, which is the larger end speed for a drag-free flight (the
     * squared speed is convex in time), including an explicit zero drag factor;
     * positive drag uses the flight's finite global bound
     * (`projectileDragFlight.fastest`), plus a spinning tail's turning speed. A
     * collider thinner than `thickness` can be crossed within one step: the stated
     * blind spot, as the resolver states its own. The point and the normal are the
     * struck collider's nearest-point reading against the projectile at the contact
     * second. The scan reads only signed separation and can defer the surface
     * witness when the collider supplies an equivalent scalar reader.
     *
     * Initial touch or penetration is reported by default. After resolving that
     * episode, `departing` names its collider. A fixed plane can then classify
     * departure for a sphere or fixed-attitude tail from the normal motion of this
     * flight, deferring only that pair until actual positive clearance or proving
     * no fresh entry in the span. Later reentry and other colliders keep the
     * original scan. A convex shape in a fixed frame certifies the same departure
     * by its supporting plane at the contact, behind which it lies whole, and a
     * continuously bounded finite convex shape for a drag-free ball. Rotating tails
     * and opaque colliders retain initial reporting unless their physical model
     * supplies a certificate.
     * Parameter projectile: The flight.
     * Parameter colliders: What it may meet; `projectilePlaneCollider` and
     * `projectileShapeCollider` build the common ones.
     * Parameter span: Seconds since launch the search covers.
     * Parameter options: The projectile's radius and tail, thinnest collider and
     * optional already-resolved initial collider.
     * Returns: The first contact, or null when the flight meets nothing in the
     * span.
     * When the span is not forward, thickness is not positive,
     * radius is negative, a tail
     * lacks an attitude, or a departure certificate is invalid.
     */
    if (span.to <= span.from)
      throw new RangeError(
        `projectile contact span ${span.from} to ${span.to} is not forward`,
      );
    if (options.thickness <= 0)
      throw new RangeError(
        `projectile contact thickness must be positive, but was ${options.thickness}`,
      );
    if (options.radius < 0)
      throw new RangeError(
        `projectile contact radius must be non-negative, but was ${options.radius}`,
      );
    if (options.tail !== undefined && projectile.attitude === undefined)
      throw new RangeError(
        "a projectile with a tail needs an attitude to turn it",
      );
    if (colliders.length === 0) return null;

    // A drag-free sphere against fixed planes meets each plane where a
    // quadratic in time crosses zero, so its first contact is read in closed
    // form with no scan and no blind spot.
    if (
      projectile.drag === undefined &&
      options.tail === undefined &&
      options.departing === undefined
    ) {
      const planes: (IAutoMovieProjectileFirstContact.IPlane | undefined)[] = colliders.map(
        (c: IAutoMovieProjectileFirstContact.ICollider): IAutoMovieProjectileFirstContact.IPlane | undefined =>
          c.plane,
      );
      if (planes.every((p: IAutoMovieProjectileFirstContact.IPlane | undefined): boolean => p !== undefined))
        return planeFirstContact(
          projectile,
          colliders,
          planes as IAutoMovieProjectileFirstContact.IPlane[],
          span,
          options.radius,
        );
    }

    // The flight is solved once and read at every second of the scan.
    const flown: IAutoMovieProjectile =
      projectile.drag === undefined || projectile.flight !== undefined
        ? projectile
        : {
            ...projectile,
            flight:
              ProjectileDragFlightImplementation.projectileDragFlight(
                projectile,
              ),
          };
    const at: (seconds: number) => IAutoMovieProjectileState =
      AutoMovieEngineAir.prepareProjectile(flown);

    // The resolver's weapon needs an owner no collider is named after.
    const ids: string[] = colliders.map(
      (c: IAutoMovieProjectileFirstContact.ICollider): string => c.id,
    );
    let owner: string = "projectile";
    while (ids.includes(owner)) owner = `${owner}'`;

    const step: number = AutoMovieEnginePhysicalProjectile.contactStep(flown, span, options);

    function tail(
      state: IAutoMovieProjectileState,
    ): IAutoMovieVector3 | undefined {
      return options.tail === undefined
        ? undefined
        : AutoMovieEngineVector3.add(
            state.position,
            AutoMovieEngineQuaternion.rotateVector(
              state.rotation!,
              options.tail,
            ),
          );
    }
    function segment(seconds: number): [IAutoMovieVector3, IAutoMovieVector3] {
      const state: IAutoMovieProjectileState = at(seconds);
      return [state.position, tail(state) ?? state.position];
    }
    const events: IAutoMovieResolveContactEvents.IEvent[] =
      AutoMovieEngineCompositionContact.resolveEvents({
        weapons: [
          {
            id: owner,
            owner,
            radius: options.radius,
            position: (seconds: number): IAutoMovieVector3 =>
              at(seconds).position,
            sample: (
              seconds: number,
            ): IAutoMovieResolveContactEvents.IWeaponFrame => {
              const state: IAutoMovieProjectileState = at(seconds);
              return { position: state.position, tail: tail(state) };
            },
            ...(options.tail === undefined
              ? {}
              : {
                  tail: (seconds: number): IAutoMovieVector3 =>
                    tail(at(seconds))!,
                }),
            // Every point of the flight moves no faster over a window than the
            // step's own bound reads over it (`projectileContactSpeed`).
            speed:
              (): IAutoMovieResolveContactEvents.Speed =>
              (from: number, to: number): number =>
                AutoMovieEnginePhysicalProjectile.contactSpeed(flown, { from, to }, options),
          },
        ],
        bodies: colliders.map(
          (
            c: IAutoMovieProjectileFirstContact.ICollider,
          ): IAutoMovieResolveContactEvents.IBody => {
            const departure: IAutoMovieProjectileFirstContact.ICollider["departure"] =
              c.departure;
            const scalar: IAutoMovieProjectileFirstContact.ICollider["distance"] =
              c.distance;
            const distance: NonNullable<
              IAutoMovieProjectileFirstContact.ICollider["distance"]
            > =
              scalar === undefined
                ? (a, b, seconds): number => c.nearest(a, b, seconds).distance
                : scalar.bind(c);
            const moving: IAutoMovieProjectileFirstContact.ICollider["speed"] =
              c.speed;
            return {
              id: c.id,
              ...(moving === undefined
                ? {}
                : {
                    speed:
                      (): IAutoMovieResolveContactEvents.Speed =>
                      (from: number, to: number): number | undefined =>
                        moving.call(c, from, to),
                  }),
              distance: (point: IAutoMovieVector3, seconds: number): number =>
                distance(point, point, seconds),
              axis: (
                a: IAutoMovieVector3,
                b: IAutoMovieVector3,
                seconds: number,
              ): number => distance(a, b, seconds),
              ...(departure === undefined
                ? {}
                : {
                    departure: (
                      contact: IAutoMovieResolveContactEvents.IInitialContact,
                    ): IAutoMovieResolveContactEvents.IDeparture | undefined =>
                      departure.call(c, flown, options, contact),
                  }),
            };
          },
        ),
        from: span.from,
        to: span.to,
        step,
      });
    const first: IAutoMovieResolveContactEvents.IEvent | undefined = events[0];
    if (first === undefined) return null;
    const collider: IAutoMovieProjectileFirstContact.ICollider = colliders.find(
      (c: IAutoMovieProjectileFirstContact.ICollider): boolean =>
        c.id === first.against,
    )!;
    const [a, b] = segment(first.seconds);
    const near: IAutoMovieProjectileFirstContact.INearest = collider.nearest(
      a,
      b,
      first.seconds,
    );
    return {
      time: first.seconds,
      point: near.point,
      normal: near.normal,
      collider: collider.id,
    };
  }

  /**
   * The sweep's step: `thickness` over the largest speed any point of the
   * projectile reaches in the span, so it moves less than the thinnest collider
   * in one step. A drag-free flight's squared speed is convex in time, so its
   * two endpoint speeds bound the span; positive drag uses the flight's finite
   * global bound; a spinning tail adds its turning speed. A step longer than
   * the span, an infinite one where the thickness outruns any speed, is the
   * span itself. A collider's departure certificate reads the same step as the
   * scan's next grid second.
   *
   * @param projectile The flight.
   * @param span Seconds since launch the search covers.
   * @param options The projectile's tail and the thinnest collider.
   * @returns The step, seconds.
   */
  export function contactStep(
    projectile: IAutoMovieProjectile,
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): number {
    /*
     * The sweep's step: `thickness` over the largest speed any point of the
     * projectile reaches in the span, so it moves less than the thinnest collider
     * in one step. A drag-free flight's squared speed is convex in time, so its
     * two endpoint speeds bound the span; positive drag uses the flight's finite
     * global bound; a spinning tail adds its turning speed. A step longer than
     * the span, an infinite one where the thickness outruns any speed, is the
     * span itself. A collider's departure certificate reads the same step as the
     * scan's next grid second.
     * Parameter projectile: The flight.
     * Parameter span: Seconds since launch the search covers.
     * Parameter options: The projectile's tail and the thinnest collider.
     * Returns: The step, seconds.
     */
    const fastest: number = AutoMovieEnginePhysicalProjectile.contactSpeed(projectile, span, options);
    return Math.min(
      span.to - span.from,
      fastest > 0 ? options.thickness / fastest : Infinity,
    );
  }

  /**
   * The largest speed any point of the projectile reaches between two seconds
   * since launch, metres per second: a drag-free flight's larger end speed (its
   * squared speed is convex in time), a drag flight's finite global bound
   * (`AutoMovieEnginePhysicalProjectile.dragFlight.fastest`), plus a spinning
   * tail's turning speed. The sweep's step and its conservative advancement
   * both read it.
   *
   * @param projectile The flight.
   * @param span Seconds since launch.
   * @param options The projectile's tail.
   * @returns The bound, metres per second.
   */
  export function contactSpeed(
    projectile: IAutoMovieProjectile,
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): number {
    /*
     * The largest speed any point of the projectile reaches between two seconds
     * since launch, metres per second: a drag-free flight's larger end speed (its
     * squared speed is convex in time), a drag flight's finite global bound
     * (`projectileDragFlight.fastest`), plus a spinning tail's turning speed. The
     * sweep's step and its conservative advancement both read it.
     * Parameter projectile: The flight.
     * Parameter span: Seconds since launch.
     * Parameter options: The projectile's tail.
     * Returns: The bound, metres per second.
     */
    // Zero drag with gravity has no finite all-time bound. Its finite-span
    // squared speed is convex, so the two endpoint speeds bound this search.
    const flightBound: number | undefined =
      projectile.drag === undefined
        ? undefined
        : (
            projectile.flight ??
            ProjectileDragFlightImplementation.projectileDragFlight(projectile)
          ).fastest;
    const centre: number =
      flightBound === undefined || flightBound === Infinity
        ? Math.max(
            AutoMovieEngineVector3.length(
              AutoMovieEngineAir.projectileAt(projectile, span.from).velocity,
            ),
            AutoMovieEngineVector3.length(
              AutoMovieEngineAir.projectileAt(projectile, span.to).velocity,
            ),
          )
        : flightBound;
    const reach: number =
      options.tail === undefined
        ? 0
        : AutoMovieEngineVector3.length(options.tail);
    const turning: number =
      projectile.attitude?.kind === "spin"
        ? ((Math.abs(projectile.attitude.rate) * Math.PI) / 180) * reach
        : 0;
    return centre + turning;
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
    /*
     * A fixed plane, solid on the side its normal points away from: the ground.
     * Parameter id: The collider's id.
     * Parameter point: A point of the plane, world metres.
     * Parameter normal: Its outward normal, non-zero.
     * Returns: The collider.
     */
    const n: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(normal);
    /*
     * The signed plane height of one endpoint.
     */
    function height(endpoint: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(endpoint, point),
        n,
      );
    }
    return {
      id,
      plane: { point: { ...point }, normal: n },
      speed: (): number => 0,
      distance: (a, b): number => Math.min(height(a), height(b)),
      departure: (
        projectile: IAutoMovieProjectile,
        options: IAutoMovieProjectileFirstContact.IOptions,
        contact: IAutoMovieResolveContactEvents.IInitialContact,
      ): IAutoMovieResolveContactEvents.IDeparture | undefined =>
        projectilePlaneDeparture(id, n, projectile, options, contact),
      nearest: (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
      ): IAutoMovieProjectileFirstContact.INearest => {
        const da: number = height(a);
        const db: number = height(b);
        const low: IAutoMovieVector3 = da <= db ? a : b;
        const d: number = Math.min(da, db);
        return {
          distance: d,
          point: AutoMovieEngineVector3.subtract(
            low,
            AutoMovieEngineVector3.scale(n, d),
          ),
          normal: n,
        };
      },
    };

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
    /*
     * An admitted convex collider placed by a fixed frame or by a reading on the
     * supplied flight clock. A fixed frame certifies an explicitly resolved
     * departure by the shape's supporting plane at the contact
     * (`projectilePlaneDeparture` with that plane's normal): the shape lies
     * behind the plane, so a projectile that leaves the plane cannot enter it
     * before the plane's witness. A continuous pose can certify one for a
     * positive-radius sphere on a drag-free flight. The proof only reaches an
     * observed positive clearance for this pair. An opaque reader, or missing
     * continuous bounds, preserves initial contact.
     * Parameter id: The collider's id.
     * Parameter shape: The shape, in its parent's frame.
     * Parameter pose: A fixed parent pose, an opaque pose reader or a continuously
     * bounded pose path in launch seconds.
     * Returns: The collider.
     */
    const source: IAutoMovieProjectileFirstContactShapePose = shapePose(pose);
    const motion:
      | IAutoMovieProjectileFirstContactCertifiedShapePose
      | undefined = source.type === "certified" ? source : undefined;
    function read(seconds: number): IAutoMovieRigidTransform {
      switch (source.type) {
        case "static":
          return source.pose;
        case "sampled":
          return source.at(seconds);
        case "certified":
          return projectileShapeDeparture.admitPose(source.at(seconds));
      }
    }
    const geometry: IAutoMoviePhysicalShape =
      motion === undefined
        ? shape
        : {
            ...shape,
            transform: projectileShapeDeparture.admitPose(shape.transform),
          };
    const still: IAutoMovieRigidTransform | undefined =
      source.type === "static" ? source.pose : undefined;
    const fixed:
      | ReturnType<typeof physicalShapeQueryImplementation.prepare>
      | undefined =
      still === undefined
        ? undefined
        : physicalShapeQueryImplementation.prepare(still, geometry);
    return {
      id,
      ...(motion !== undefined
        ? {
            departure: (
              projectile: IAutoMovieProjectile,
              options: IAutoMovieProjectileFirstContact.IOptions,
              contact: IAutoMovieResolveContactEvents.IInitialContact,
            ): IAutoMovieResolveContactEvents.IDeparture | undefined =>
              projectileShapeDeparture(
                id,
                geometry,
                read,
                motion,
                projectile,
                options,
                contact,
              ),
          }
        : still !== undefined
          ? {
              // A shape in a fixed frame does not move.
              speed: (): number => 0,
              // A fixed convex shape lies behind its supporting plane at the
              // contact, so a projectile leaving that plane leaves the shape:
              // the plane's own departure proof holds for it.
              departure: (
                projectile: IAutoMovieProjectile,
                options: IAutoMovieProjectileFirstContact.IOptions,
                contact: IAutoMovieResolveContactEvents.IInitialContact,
              ): IAutoMovieResolveContactEvents.IDeparture | undefined => {
                if (options.departing !== id) return undefined;
                const state: IAutoMovieProjectileState = AutoMovieEngineAir.projectileAt(
                  projectile,
                  contact.from,
                );
                const end: IAutoMovieVector3 =
                  options.tail === undefined || state.rotation === undefined
                    ? state.position
                    : AutoMovieEngineVector3.add(
                        state.position,
                        AutoMovieEngineQuaternion.rotateVector(
                          state.rotation,
                          options.tail,
                        ),
                      );
                return projectilePlaneDeparture(
                  id,
                  AutoMovieEnginePhysics.physicalShapeNearest(still, geometry, state.position, end)
                    .normal,
                  projectile,
                  options,
                  contact,
                );
              },
            }
          : {}),
      distance: (a, b, seconds): number =>
        fixed === undefined
          ? physicalShapeQueryImplementation.physicalShapeQueryDirect(
              read(seconds),
              geometry,
              a,
              b,
              undefined,
              false,
            )
          : fixed(a, b),
      nearest: (
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
        seconds: number,
      ): IAutoMovieProjectileFirstContact.INearest => {
        const near: IAutoMoviePhysicalShapeNearest.IResult =
          AutoMovieEnginePhysics.physicalShapeNearest(read(seconds), geometry, a, b);
        return {
          distance: near.distance,
          point: near.point,
          normal: near.normal,
        };
      },
    };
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
    /*
     * March a IAutoMovieProjectile over `[0, tMax]` in `steps` straight
     * segments and return the first time/point its path enters `sphere`, or `null`
     * if it never does within the window. Sampling the arc as segments keeps the
     * test exact per segment (the projectile is smooth, so a modest `steps`
     * resolves the contact time closely).
     */
    if (tMax <= 0)
      throw new RangeError(`projectile hit tMax must be > 0, but was ${tMax}`);
    if (steps < 1)
      throw new RangeError(`projectile hit steps must be >= 1, but was ${steps}`);

    const at: (seconds: number) => IAutoMovieProjectileState =
      AutoMovieEngineAir.prepareProjectile(projectile);
    const dt: number = tMax / steps;
    let prev: IAutoMovieVector3 = at(0).position;
    for (let i: number = 1; i <= steps; ++i) {
      const t: number = i * dt;
      const cur: IAutoMovieVector3 = at(t).position;
      const s: number | null = AutoMovieEnginePhysicalProjectile.segmentSphere(
        prev,
        cur,
        sphere.center,
        sphere.radius,
      );
      if (s !== null)
        return {
          time: (i - 1) * dt + s * dt,
          point: AutoMovieEngineVector3.lerp(prev, cur, s),
        };
      prev = cur;
    }
    return null;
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
    /*
     * First intersection of the segment `a→b` with a sphere, as the parameter `s ∈
     * [0, 1]` where contact begins (`a + s·(b−a)`), or `null` if the segment never
     * touches the sphere. If `a` already lies inside, returns `0`.
     *
     * Solves `|a + s·d − c|² = r²` (a quadratic in `s`) and returns the entry root
     * that falls within the segment. A degenerate segment (`a == b`) reduces to a
     * point-in-sphere test.
     */
    if (radius <= 0)
      throw new RangeError(
        `segment sphere radius must be > 0, but was ${radius}`,
      );

    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, a);
    const m: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(a, c);
    const A: number = AutoMovieEngineVector3.dot(d, d);
    const C: number = AutoMovieEngineVector3.dot(m, m) - radius * radius;
    if (A === 0) return C <= 0 ? 0 : null; // a == b: point test
    const B: number = 2 * AutoMovieEngineVector3.dot(m, d);
    const disc: number = B * B - 4 * A * C;
    if (disc < 0) return null;
    const root: number = Math.sqrt(disc);
    const s1: number = (-B - root) / (2 * A); // entry
    const s2: number = (-B + root) / (2 * A); // exit
    if (s1 >= 0 && s1 <= 1) return s1; // enters within the segment
    if (s1 < 0 && s2 >= 0) return 0; // a is inside the sphere
    return null; // intersection lies off the segment
  }
}

/*
 * A drag-free sphere's first contact with fixed planes, in closed form. Its
 * centre is `origin + v t + g t^2 / 2`, so its height over a plane less its
 * radius is `a t^2 + b t + c` with `a = (g . n) / 2`, `b = v . n` and `c =
 * (origin - point) . n - radius`: the contact is the least second in the span
 * where that falls to zero, or the span's start where it is already at or
 * below zero (an initial touch is reported, as the sweep reports it). Of two
 * planes met at one second, the first listed is kept, the sweep's tie rule.
 * The point and normal are the plane's nearest-point reading there.
 */
function planeFirstContact(
  projectile: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  planes: readonly IAutoMovieProjectileFirstContact.IPlane[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  radius: number,
): IAutoMovieHit | null {
  let best: number = Infinity;
  let which: number = -1;
  planes.forEach((plane: IAutoMovieProjectileFirstContact.IPlane, k: number): void => {
    const n: IAutoMovieVector3 = plane.normal;
    const a: number = 0.5 * AutoMovieEngineVector3.dot(projectile.gravity, n);
    const b: number = AutoMovieEngineVector3.dot(projectile.velocity, n);
    const c: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(projectile.origin, plane.point),
        n,
      ) - radius;
    const at: number = firstNonPositive(a, b, c, span.from, span.to);
    if (at < best) {
      best = at;
      which = k;
    }
  });
  if (which < 0) return null;
  const collider: IAutoMovieProjectileFirstContact.ICollider = colliders[which]!;
  const centre: IAutoMovieVector3 = AutoMovieEngineAir.projectileAt(projectile, best).position;
  const near: IAutoMovieProjectileFirstContact.INearest = collider.nearest(
    centre,
    centre,
    best,
  );
  return {
    time: best,
    point: near.point,
    normal: near.normal,
    collider: collider.id,
  };
}

/*
 * The least second in [from, to] where `a t^2 + b t + c <= 0`, or Infinity
 * where there is none: `from` itself where it already holds, else the first
 * root after it, by the cancellation-free quadratic formula (Press et al.,
 * Numerical Recipes, 5.6).
 */
function firstNonPositive(
  a: number,
  b: number,
  c: number,
  from: number,
  to: number,
): number {
  function value(t: number): number {
    return (a * t + b) * t + c;
  }
  if (value(from) <= 0) return from;
  const roots: number[] = [];
  if (a === 0) {
    if (b !== 0) roots.push(-c / b);
  } else {
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant >= 0) {
      const q: number =
        -(b + (b >= 0 ? 1 : -1) * Math.sqrt(discriminant)) / 2;
      roots.push(q / a);
      if (q !== 0) roots.push(c / q);
    }
  }
  let least: number = Infinity;
  for (const root of roots)
    if (root > from && root <= to && root < least) least = root;
  if (least === Infinity) return least;

  // The formula's root can round a few doubles to either side of the
  // crossing. A contact is the first second at or inside the surface, as
  // the sweep reports it, so settle on the least double after `from` whose
  // value is not positive: up while the root reads clear, then down while
  // the double before it still touches.
  let t: number = least;
  for (let k: number = 0; k < 64 && value(t) > 0 && t < to; ++k)
    t = adjacent(t, 1);
  for (let k: number = 0; k < 64; ++k) {
    const before: number = adjacent(t, -1);
    if (!(before > from) || value(before) > 0) break;
    t = before;
  }
  return value(t) <= 0 ? t : Infinity;
}

/*
 * The double next to a finite `x` toward positive (`1`) or negative (`-1`)
 * infinity, by its bit pattern.
 */
function adjacent(x: number, direction: 1 | -1): number {
  if (x === 0)
    return direction > 0 ? Number.MIN_VALUE : -Number.MIN_VALUE;
  BITS_FLOAT[0] = x;
  // The magnitude's bits, low word first (little-endian), grow away from
  // zero and shrink toward it.
  const LOW: number = LITTLE ? 0 : 1;
  const HIGH: number = LITTLE ? 1 : 0;
  if ((x > 0) === direction > 0) {
    BITS_WORDS[LOW] = BITS_WORDS[LOW]! + 1;
    if (BITS_WORDS[LOW] === 0) BITS_WORDS[HIGH] = BITS_WORDS[HIGH]! + 1;
  } else {
    if (BITS_WORDS[LOW] === 0) BITS_WORDS[HIGH] = BITS_WORDS[HIGH]! - 1;
    BITS_WORDS[LOW] = BITS_WORDS[LOW]! - 1;
  }
  return BITS_FLOAT[0]!;
}

/*
 * A double's bits, read and written through one shared buffer, and whether
 * the platform stores its low word first.
 */
const BITS_FLOAT: Float64Array = new Float64Array(1);

const BITS_WORDS: Uint32Array = new Uint32Array(BITS_FLOAT.buffer);

const LITTLE: boolean = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/*
 * Admit the earlier untagged spellings once at the boundary; the tagged modes
 * pass through. An untagged reader function is the opaque sampled mode, as on
 * master. An untagged continuous pose is recognized by its `at` reader rather
 * than by a `bound` member, so a fixed pose that carries an unrelated
 * `bound: undefined` stays static.
 */
function shapePose(
  input: IAutoMovieProjectileFirstContact.IShapePoseInput,
): IAutoMovieProjectileFirstContactShapePose {
  if ("type" in input) return input;
  if (typeof input === "function") return { type: "sampled", at: input };
  if ("at" in input) {
    const source: IAutoMovieProjectileFirstContactContinuousPose = input;
    return {
      type: "certified",
      at: (seconds: number): IAutoMovieRigidTransform => source.at(seconds),
      bound: (
        from: number,
        to: number,
      ): IAutoMovieProjectileFirstContact.IMotionBound | undefined =>
        source.bound(from, to),
    };
  }
  return { type: "static", pose: input };
}
