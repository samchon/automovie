import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFlight,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveContactEvents } from "../continuous-contact/prepareResolveContactEvents";
import type { IBallisticProjectileKinematics } from "../projectile-flight/IBallisticProjectileKinematics";
import type { IProjectileDragSearch } from "../projectile-flight/IProjectileDragSearch";
import { prepareBallisticProjectileKinematics } from "../projectile-flight/prepareBallisticProjectileKinematics";
import { prepareProjectileDragFlight } from "../projectile-flight/prepareProjectileDragFlight";
import { prepareProjectileDragSearch } from "../projectile-flight/prepareProjectileDragSearch";
import type { IFirstProjectileContactPlaneCollider } from "./IFirstProjectileContactPlaneCollider";
import { firstFixedRoundContact } from "./firstFixedRoundContact";
import { prepareFirstProjectileContactAdjacent } from "./prepareFirstProjectileContactAdjacent";
import { preparePlaneCrossing } from "./preparePlaneCrossing";
import { preparePlaneFirstContact } from "./preparePlaneFirstContact";
import { prepareProjectileContactFrame } from "./prepareProjectileContactFrame";
import { prepareProjectileContactSpeed } from "./prepareProjectileContactSpeed";
import { readProjectileContactStep } from "./readProjectileContactStep";

/** Resolve the first contact on the flight and retain its prepared prefix when requested. */
export function findFirstProjectileContact(
  projectile: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  options: IAutoMovieProjectileFirstContact.IOptions,
  retain?: (projectile: IAutoMovieProjectile) => void,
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
   * positive drag uses the still-air global bound or the prepared Hermite
   * interval bounds with wind. A spinning tail adds turning speed. A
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
   * @param projectile The flight.
   * @param colliders What it may meet; `projectilePlaneCollider` and
   * `projectileShapeCollider` build the common ones.
   * @param span Seconds since launch the search covers.
   * @param options The projectile's radius and tail, thinnest collider and
   * optional already-resolved initial collider.
   * @returns The first contact, or null when the flight meets nothing in the
   * span.
   * When the span is not forward, thickness is not positive,
   * radius is negative, a tail
   * lacks an attitude, or a departure certificate is invalid.
   */
  if (span.end <= span.start)
    throw new RangeError(
      `projectile contact span ${span.start} to ${span.end} is not forward`,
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
    const planes: IFirstProjectileContactPlaneCollider[] = colliders.flatMap(
      (
        collider: IAutoMovieProjectileFirstContact.ICollider,
      ): IFirstProjectileContactPlaneCollider[] =>
        collider.plane === undefined
          ? []
          : [{ collider, plane: collider.plane }],
    );
    if (planes.length === colliders.length)
      return preparePlaneFirstContact(
        projectile,
        planes,
        options.radius,
      )(span);
  }
  if (projectile.drag === undefined && options.departing === undefined) {
    const round: IAutoMovieHit | null | undefined =
      firstFixedRoundContact(projectile, colliders, span, options);
    if (round !== undefined) return round;
  }

  // A finite scan shares its dense output between grid samples, refinements
  // and the departure certificate. Only a caller preparing playback keeps
  // the portion through the resolved end.
  const search: IProjectileDragSearch | undefined =
    projectile.drag === undefined || span.end === Infinity
      ? undefined
      : prepareProjectileDragSearch(projectile, span.end);
  const flight: IAutoMovieProjectileFlight | undefined =
    search?.flight ??
    projectile.flight ??
    (projectile.drag === undefined
      ? undefined
      : prepareProjectileDragFlight(
          projectile,
        ));
  const flown: IAutoMovieProjectile =
    flight === undefined || flight === projectile.flight
      ? projectile
      : { ...projectile, flight };
  const ballistic: IBallisticProjectileKinematics | undefined =
    projectile.drag === undefined
      ? prepareBallisticProjectileKinematics(projectile)
      : undefined;

  // The resolver's weapon needs an owner no collider is named after: a name
  // longer than every one of theirs.
  const owner: string = "projectile".padEnd(
    1 +
      Math.max(
        ...colliders.map(
          (c: IAutoMovieProjectileFirstContact.ICollider): number =>
            c.id.length,
        ),
      ),
    "'",
  );

  // A capsule contains its leading sphere at every attitude. A confirmed
  // plane crossing by that sphere therefore bounds the entire mixed scan,
  // including a spinning tail. Keep the original collider order and check
  // the witness with the displayed position in case projection rounded it
  // onto the wrong side. An initial departure needs its full search.
  let window: IAutoMovieProjectileFirstContact.ISpan = span;
  if (ballistic !== undefined) {
    const above: (x: number) => number = prepareFirstProjectileContactAdjacent(
      1,
    );
    const below: (x: number) => number = prepareFirstProjectileContactAdjacent(
      -1,
    );
    for (const collider of colliders) {
      if (
        collider.plane === undefined ||
        collider.id === options.departing ||
        collider.distance === undefined
      ) continue;
      const at: number = preparePlaneCrossing(
        projectile, collider.plane, options.radius, above, below,
      )(span.start, window.end);
      if (at <= span.start || at >= window.end) continue;
      const end: number = Math.min(above(at), window.end);
      const point: IAutoMovieVector3 = ballistic.position(end);
      if (collider.distance(point, point, end) <= options.radius)
        window = { start: span.start, end };
    }
  }
  const fastest: ReturnType<typeof prepareProjectileContactSpeed> = prepareProjectileContactSpeed(
    flown,
    options,
    ballistic?.velocity,
    window,
  );
  const step: number = readProjectileContactStep(
    window,
    options,
    fastest(window),
  );

  // The same resolver sees the fixed and opaque candidates. A drag-free
  // sphere's geometry needs only its centre at each of those scan instants.
  const offset: IAutoMovieVector3 | undefined = options.tail;
  const sample: (t: number) => IAutoMovieResolveContactEvents.IWeaponFrame =
    offset === undefined && ballistic !== undefined
      ? (t: number): IAutoMovieResolveContactEvents.IWeaponFrame => ({
          position: ballistic.position(t),
          tail: undefined,
        })
      : prepareProjectileContactFrame(flown, offset);
  const events: IAutoMovieResolveContactEvents.IEvent[] =
    prepareResolveContactEvents({
      weapons: [
        {
          id: owner,
          owner,
          radius: options.radius,
          position: (t: number): IAutoMovieVector3 => sample(t).position,
          sample,
          ...(offset === undefined
            ? {}
            : { tail: (t: number): IAutoMovieVector3 => sample(t).tail! }),
          // Every point of the flight moves no faster over a window than the
          // step's own bound reads over it (`prepareProjectileContactSpeed`).
          speed:
            (): IAutoMovieResolveContactEvents.Speed =>
            (start: number, end: number): number =>
              fastest({ start: start, end: end }),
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
              ? (a, b, t): number => c.nearest(a, b, t).distance
              : scalar.bind(c);
          const departs:
            | ((
                contact: IAutoMovieResolveContactEvents.IInitialContact,
              ) => IAutoMovieResolveContactEvents.IDeparture | undefined)
            | undefined = departure === undefined
              ? undefined
              : departure.prepare === undefined
                ? (contact) => departure.call(c, flown, options, contact)
                : departure.prepare(flown, options);
          const moving: IAutoMovieProjectileFirstContact.ICollider["speed"] =
            c.speed;
          return {
            id: c.id,
            ...(moving === undefined
              ? {}
              : {
                  speed:
                    (): IAutoMovieResolveContactEvents.Speed =>
                    (start: number, end: number): number | undefined =>
                      moving.call(c, start, end),
                }),
            distance: (point: IAutoMovieVector3, t: number): number =>
              distance(point, point, t),
            axis: (
              a: IAutoMovieVector3,
              b: IAutoMovieVector3,
              t: number,
            ): number => distance(a, b, t),
            ...(departs === undefined ? {} : { departure: departs }),
          };
        },
      ),
      step,
    })(window.start, window.end);
  const first: IAutoMovieResolveContactEvents.IEvent | undefined = events[0];
  function finish(hit: IAutoMovieHit | null): IAutoMovieHit | null {
    if (retain !== undefined && search !== undefined)
      retain({ ...projectile, flight: search.finish(hit?.time ?? span.end) });
    return hit;
  }
  if (first === undefined) return finish(null);
  const collider: IAutoMovieProjectileFirstContact.ICollider = colliders.find(
    (c: IAutoMovieProjectileFirstContact.ICollider): boolean =>
      c.id === first.against,
  )!;
  const met: IAutoMovieResolveContactEvents.IWeaponFrame = sample(first.time);
  const near: IAutoMovieProjectileFirstContact.INearest = collider.nearest(
    met.position,
    met.tail ?? met.position,
    first.time,
  );
  return finish({
    time: first.time,
    point: near.point,
    normal: near.normal,
    collider: collider.id,
  });
}
