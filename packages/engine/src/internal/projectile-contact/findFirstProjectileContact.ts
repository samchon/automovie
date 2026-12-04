import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieHit,
  IAutoMovieProjectileFlight,
  IAutoMovieVector3,
  IAutoMovieResolveContactEvents,
  IAutoMovieProjectileState,
} from "@automovie/interface";

import { AutoMovieEngineCompositionContact } from "../../composition/AutoMovieEngineCompositionContact";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineAir } from "../../physics/AutoMovieEngineAir";
import type { IBallisticProjectileKinematics } from "../projectile-flight/IBallisticProjectileKinematics";
import type { IProjectileDragSearch } from "../projectile-flight/IProjectileDragSearch";
import { prepareBallisticProjectileKinematics } from "../projectile-flight/prepareBallisticProjectileKinematics";
import { prepareProjectileDragFlight } from "../projectile-flight/prepareProjectileDragFlight";
import { prepareProjectileDragSearch } from "../projectile-flight/prepareProjectileDragSearch";
import type { IFixedRoundCollider } from "./IFixedRoundCollider";
import type { IPreparedProjectileCollider } from "./IPreparedProjectileCollider";
import type { IProjectileContactRound } from "./IProjectileContactRound";
import { prepareProjectileContactSpeed } from "./prepareProjectileContactSpeed";
import { prepareProjectileRoundContact } from "./prepareProjectileRoundContact";
import { projectileFixedRound } from "./projectileFixedRound";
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
    const planes: IPlaneCollider[] = colliders.flatMap(
      (
        collider: IAutoMovieProjectileFirstContact.ICollider,
      ): IPlaneCollider[] =>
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

  const fastest = prepareProjectileContactSpeed(
    flown,
    options,
    ballistic?.velocity,
    span,
  );
  const step: number = readProjectileContactStep(span, options, fastest(span));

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
    AutoMovieEngineCompositionContact.prepareResolveEvents({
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
    })(span.start, span.end);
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

/*
 * A collider that is a fixed plane.
 */
interface IPlaneCollider {
  collider: IAutoMovieProjectileFirstContact.ICollider;
  plane: IAutoMovieProjectileFirstContact.IPlane;
}

interface IRoundCollider {
  readonly collider: IAutoMovieProjectileFirstContact.ICollider;
  readonly round: IProjectileContactRound;
}

function firstFixedRoundContact(
  projectile: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  options: IAutoMovieProjectileFirstContact.IOptions,
): IAutoMovieHit | null | undefined {
  if (
    !Number.isFinite(span.start) ||
    !Number.isFinite(span.end) ||
    !Number.isFinite(options.radius)
  ) return undefined;

  let tail: IAutoMovieVector3 | undefined;
  if (options.tail !== undefined) {
    if (projectile.attitude?.kind !== "fixed") return undefined;
    tail = AutoMovieEngineQuaternion.rotateVector(
      projectile.attitude.rotation ?? AutoMovieEngineQuaternion.identity(),
      options.tail,
    );
    if (!finiteProjectileVector(tail)) return undefined;
  }

  const fixed: (IPlaneCollider | IRoundCollider)[] = [];
  for (const collider of colliders) {
    if (collider.plane !== undefined) {
      fixed.push({ collider, plane: collider.plane });
      continue;
    }
    const admission: IFixedRoundCollider | undefined =
      (collider as IPreparedProjectileCollider)[projectileFixedRound];
    if (
      admission === undefined ||
      collider.distance !== admission.distance ||
      collider.nearest !== admission.nearest ||
      !Number.isFinite(admission.geometry.radius) ||
      !finiteProjectileVector(admission.geometry.a) ||
      !finiteProjectileVector(admission.geometry.b)
    ) return undefined;
    fixed.push({ collider, round: admission.geometry });
  }
  if (
    !finiteProjectileVector(projectile.origin) ||
    !finiteProjectileVector(projectile.velocity) ||
    !finiteProjectileVector(projectile.gravity)
  ) return undefined;

  const round = prepareProjectileRoundContact(
    projectile,
    span,
    options.radius,
    tail,
  );
  const doubleAbove: (x: number) => number = prepareAdjacent(1);
  const doubleBelow: (x: number) => number = prepareAdjacent(-1);
  let time: number = Infinity;
  let which: IAutoMovieProjectileFirstContact.ICollider | undefined;
  for (const entry of fixed) {
    const candidate: number | undefined =
      "plane" in entry
        ? preparePlaneCrossing(
            projectile,
            entry.plane,
            options.radius,
            doubleAbove,
            doubleBelow,
            tail,
          )(span.start, span.end)
        : round(entry.round);
    if (candidate === undefined) return undefined;
    if (candidate < time) {
      time = candidate;
      which = entry.collider;
    }
  }
  if (which === undefined) return null;

  const centre: IAutoMovieVector3 =
    AutoMovieEngineAir.prepareProjectile(projectile)(time).position;
  const nearest: IAutoMovieProjectileFirstContact.INearest = which.nearest(
    centre,
    tail === undefined ? centre : AutoMovieEngineVector3.add(centre, tail),
    time,
  );
  return {
    time,
    point: nearest.point,
    normal: nearest.normal,
    collider: which.id,
  };
}

function finiteProjectileVector(vector: IAutoMovieVector3): boolean {
  return Number.isFinite(vector.x) &&
    Number.isFinite(vector.y) &&
    Number.isFinite(vector.z);
}

/** Bind the swept endpoints when the query needs the flight state. */
function prepareProjectileContactFrame(
  projectile: IAutoMovieProjectile,
  offset: IAutoMovieVector3 | undefined,
): (seconds: number) => IAutoMovieResolveContactEvents.IWeaponFrame {
  const at: (seconds: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile(projectile);
  if (offset === undefined)
    return (seconds: number): IAutoMovieResolveContactEvents.IWeaponFrame => ({
      position: at(seconds).position,
      tail: undefined,
    });
  return (seconds: number): IAutoMovieResolveContactEvents.IWeaponFrame => {
    const { position, rotation }: IAutoMovieProjectileState = at(seconds);
    return {
      position,
      tail: AutoMovieEngineVector3.add(
        position,
        AutoMovieEngineQuaternion.rotateVector(rotation!, offset),
      ),
    };
  };
}

/*
 * Prepare a drag-free sphere's first contact with fixed planes, in closed form. Its
 * centre is `origin + v t + g t^2 / 2`, so its height over a plane less its
 * radius is `a t^2 + b t + c` with `a = (g . n) / 2`, `b = v . n` and `c =
 * (origin - point) . n - radius`: the contact is the least second in the span
 * where that falls to zero, or the span's start where it is already at or
 * below zero (an initial touch is reported, as the sweep reports it). Of two
 * planes met at one second, the first listed is kept, the sweep's tie rule.
 * The point and normal are the plane's nearest-point reading there.
 */
function preparePlaneFirstContact(
  projectile: IAutoMovieProjectile,
  planes: readonly IPlaneCollider[],
  radius: number,
): (span: IAutoMovieProjectileFirstContact.ISpan) => IAutoMovieHit | null {
  const doubleAbove: (x: number) => number = prepareAdjacent(1);
  const doubleBelow: (x: number) => number = prepareAdjacent(-1);
  const crossings: ((start: number, end: number) => number)[] = planes.map(
    ({ plane }: IPlaneCollider): ((start: number, end: number) => number) =>
      preparePlaneCrossing(projectile, plane, radius, doubleAbove, doubleBelow),
  );
  const at: (t: number) => IAutoMovieProjectileState =
    AutoMovieEngineAir.prepareProjectile(projectile);
  return (
    span: IAutoMovieProjectileFirstContact.ISpan,
  ): IAutoMovieHit | null => {
    let time: number = Infinity;
    let which: number = -1;
    for (let k: number = 0; k < crossings.length; ++k) {
      const crossed: number = crossings[k]!(span.start, span.end);
      if (crossed < time) {
        time = crossed;
        which = k;
      }
    }
    if (which < 0) return null;
    const collider: IAutoMovieProjectileFirstContact.ICollider =
      planes[which]!.collider;
    const centre: IAutoMovieVector3 = at(time).position;
    const near: IAutoMovieProjectileFirstContact.INearest = collider.nearest(
      centre,
      centre,
      time,
    );
    return {
      time,
      point: near.point,
      normal: near.normal,
      collider: collider.id,
    };
  };
}

function preparePlaneCrossing(
  projectile: IAutoMovieProjectile,
  plane: IAutoMovieProjectileFirstContact.IPlane,
  radius: number,
  doubleAbove: (x: number) => number,
  doubleBelow: (x: number) => number,
  tail?: IAutoMovieVector3,
): (start: number, end: number) => number {
  const n: IAutoMovieVector3 = plane.normal;
  const extent: number = tail === undefined
    ? radius
    : radius - Math.min(0, AutoMovieEngineVector3.dot(tail, n));
  return prepareFirstNonPositive(
    0.5 * AutoMovieEngineVector3.dot(projectile.gravity, n),
    AutoMovieEngineVector3.dot(projectile.velocity, n),
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(projectile.origin, plane.point),
      n,
    ) - extent,
    doubleAbove,
    doubleBelow,
  );
}

/*
 * Prepare `a t^2 + b t + c` for the least second from `start` to `end` where it
 * is not positive, or Infinity where there is none: `start` itself where it
 * already holds, else the first root after it, by the cancellation-free
 * quadratic formula (Press et al., Numerical Recipes, 5.6).
 */
function prepareFirstNonPositive(
  a: number,
  b: number,
  c: number,
  doubleAbove: (x: number) => number,
  doubleBelow: (x: number) => number,
): (start: number, end: number) => number {
  function value(t: number): number {
    return (a * t + b) * t + c;
  }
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
  return (start: number, end: number): number => {
    if (value(start) <= 0) return start;
    let least: number = Infinity;
    for (const root of roots)
      if (root > start && root <= end && root < least) least = root;
    if (least === Infinity) return least;

    // The formula's root can round a few doubles to either side of the
    // crossing. A contact is the first second at or inside the surface, as
    // the sweep reports it, so settle on the least double after `start` whose
    // value is not positive: up while the root reads clear, then down while
    // the double before it still touches.
    let t: number = least;
    for (let k: number = 0; k < 64 && value(t) > 0 && t < end; ++k)
      t = doubleAbove(t);
    for (let k: number = 0; k < 64; ++k) {
      const before: number = doubleBelow(t);
      if (!(before > start) || value(before) > 0) break;
      t = before;
    }
    return value(t) <= 0 ? t : Infinity;
  };
}

/*
 * Prepare a direction for the double next to a finite `x` toward positive (`1`)
 * or negative (`-1`) infinity, by its bit pattern.
 */
function prepareAdjacent(direction: 1 | -1): (x: number) => number {
  const smallest: number =
    direction > 0 ? Number.MIN_VALUE : -Number.MIN_VALUE;
  return (x: number): number => {
    if (x === 0) return smallest;
    const bits: DataView = new DataView(new ArrayBuffer(8));
    bits.setFloat64(0, x);
    const high: number = bits.getUint32(0);
    const low: number = bits.getUint32(4);

    // The magnitude's bits grow away from zero and shrink toward it.
    if (x > 0 === direction > 0) {
      bits.setUint32(4, low + 1);
      bits.setUint32(0, high + (low === 0xffffffff ? 1 : 0));
    } else {
      bits.setUint32(4, low - 1);
      bits.setUint32(0, high - (low === 0 ? 1 : 0));
    }
    return bits.getFloat64(0);
  };
}
