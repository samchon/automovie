import type {
  IAutoMovieHit,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFirstContactCertifiedShapePose,
  IAutoMovieProjectileFirstContactContinuousPose,
  IAutoMovieProjectileFirstContactShapePose,
  IAutoMovieProjectileState,
  IAutoMovieResolveContactEvents,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { ProjectileDragFlightImplementation } from "./ProjectileDragFlightImplementation";
import { physicalShapeNearest } from "./physicalShapeNearest";
import { physicalShapeQueryImplementation } from "./physicalShapeQueryImplementation";
import { projectileAt } from "./projectileAt";
import { projectilePlaneDeparture } from "./projectilePlaneDeparture";
import { projectileShapeDeparture } from "./projectileShapeDeparture";
import { AutoMovieEngineCompositionContact } from "../../composition/AutoMovieEngineCompositionContact";

/*
 * Private implementation of the projectile operation and its related readers.
 */
export namespace ProjectileFirstContactImplementation {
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
  export function projectileFirstContact(
    projectile: IAutoMovieProjectile,
    colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): IAutoMovieHit | null {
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
      const planes: (IPlane | undefined)[] = colliders.map(
        (c: IAutoMovieProjectileFirstContact.ICollider): IPlane | undefined =>
          PLANES.get(c),
      );
      if (planes.every((p: IPlane | undefined): boolean => p !== undefined))
        return planeFirstContact(
          projectile,
          colliders,
          planes as IPlane[],
          span,
          options.radius,
        );
    }

    // The resolver's weapon needs an owner no collider is named after.
    const ids: ReadonlySet<string> = new Set(
      colliders.map(
        (c: IAutoMovieProjectileFirstContact.ICollider): string => c.id,
      ),
    );
    let owner: string = "projectile";
    while (ids.has(owner)) owner = `${owner}'`;

    const step: number = projectileContactStep(projectile, span, options);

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
      const state: IAutoMovieProjectileState = projectileAt(
        projectile,
        seconds,
      );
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
              projectileAt(projectile, seconds).position,
            sample: (
              seconds: number,
            ): IAutoMovieResolveContactEvents.IWeaponFrame => {
              const state: IAutoMovieProjectileState = projectileAt(
                projectile,
                seconds,
              );
              return { position: state.position, tail: tail(state) };
            },
            ...(options.tail === undefined
              ? {}
              : {
                  tail: (seconds: number): IAutoMovieVector3 =>
                    tail(projectileAt(projectile, seconds))!,
                }),
            // Every point of the flight moves no faster over a window than the
            // step's own bound reads over it (`projectileContactSpeed`).
            speed:
              (): IAutoMovieResolveContactEvents.Speed =>
              (from: number, to: number): number =>
                projectileContactSpeed(projectile, { from, to }, options),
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
                      departure.call(c, projectile, options, contact),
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
  export function projectileContactStep(
    projectile: IAutoMovieProjectile,
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): number {
    const fastest: number = projectileContactSpeed(projectile, span, options);
    return Math.min(
      span.to - span.from,
      fastest > 0 ? options.thickness / fastest : Infinity,
    );
  }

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
  export function projectileContactSpeed(
    projectile: IAutoMovieProjectile,
    span: IAutoMovieProjectileFirstContact.ISpan,
    options: IAutoMovieProjectileFirstContact.IOptions,
  ): number {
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
              projectileAt(projectile, span.from).velocity,
            ),
            AutoMovieEngineVector3.length(
              projectileAt(projectile, span.to).velocity,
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

  /*
   * A fixed plane, solid on the side its normal points away from: the ground.
   * Parameter id: The collider's id.
   * Parameter point: A point of the plane, world metres.
   * Parameter normal: Its outward normal, non-zero.
   * Returns: The collider.
   */
  export function projectilePlaneCollider(
    id: string,
    point: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): IAutoMovieProjectileFirstContact.ICollider {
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
    const collider: IAutoMovieProjectileFirstContact.ICollider = {
      id,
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
    PLANES.set(collider, { point: { ...point }, normal: n });
    return collider;
  }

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
  export function projectileShapeCollider(
    id: string,
    shape: IAutoMoviePhysicalShape,
    pose: IAutoMovieProjectileFirstContact.IShapePoseInput,
  ): IAutoMovieProjectileFirstContact.ICollider {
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
                const state: IAutoMovieProjectileState = projectileAt(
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
                  physicalShapeNearest(still, geometry, state.position, end)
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
          physicalShapeNearest(read(seconds), geometry, a, b);
        return {
          distance: near.distance,
          point: near.point,
          normal: near.normal,
        };
      },
    };
  }
}

/*
 * A plane collider's plane, by the collider `projectilePlaneCollider` built.
 */
interface IPlane {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

/*
 * The planes of the colliders `projectilePlaneCollider` built, so the first
 * contact can recognize a plane without reading it.
 */
const PLANES: WeakMap<IAutoMovieProjectileFirstContact.ICollider, IPlane> =
  new WeakMap();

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
  planes: readonly IPlane[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  radius: number,
): IAutoMovieHit | null {
  let best: number = Infinity;
  let which: number = -1;
  planes.forEach((plane: IPlane, k: number): void => {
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
  const centre: IAutoMovieVector3 = projectileAt(projectile, best).position;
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
