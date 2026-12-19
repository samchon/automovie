import {
  AutoMovieCoreAir,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysicalProjectile,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieHit,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionRigidShapeRound,
  IAutoMovieMotionRigidShapeUpright,
  IAutoMovieMotionSupportPlane,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import type { IRigidTrack } from "./IRigidTrack";

/** One stretch of a body's path, from a second since it was let go. */
interface ISegment {
  readonly start: number;
  readonly at: (elapsed: number) => IAutoMovieMotionFrameSample;
}

/**
 * Let a ball, or a body that keeps its attitude, fly, bounce, roll and slide
 * on fixed planes.
 *
 * - It flies the drag-free parabola of `AutoMovieCoreAir.prepareProjectile`,
 *   and meets the planes where
 *   `AutoMovieCorePhysicalProjectile.firstContact` solves the roots of its
 *   centre at its radius from each. A plane it starts on and leaves is not a
 *   contact.
 * - At a plane that states no friction it stops (the `stick` outcome, no
 *   deeper than the contact).
 * - A ball bounces by `AutoMovieCorePhysicalProjectile.prepareContinueFlight`,
 *   with the plane's restitution and friction and its own spin, and rolls at
 *   the plane's rolling resistance once a rebound would rise less than its
 *   radius. A ball let go on a plane without a stated spin starts without
 *   contact slip: the core's contact slides at `v_t - r (w × n)`, so
 *   `w = n × v / r`.
 * - A body that keeps its attitude only slides: Coulomb friction slows it at
 *   `μ g_n`, the law the core's `roll` outcome applies with its coefficient.
 * - A roll or a slide is swept on, while it lasts, as the projectile it is
 *   (its deceleration its only acceleration), so it meets the other planes in
 *   its way.
 * - A ball turns at its spin by the exponential map, `q(t) = exp(w t) q0`
 *   (Bullet d3afe76132, src/LinearMath/btTransformUtil.h,
 *   `btTransformUtil::integrateTransform`), and rolls through `s / r` about
 *   `n × v`.
 *
 * Refused: a roll or a slide on a plane that is not level, an upright body
 * that would bounce or rest against gravity, a body starting inside a plane,
 * and contacts that never let the clock advance.
 *
 * @param props The shape, its frame at the launch, its launch velocity and
 *   spin, gravity, the planes, the seconds it may move, its declared path and
 *   location.
 * @returns Its root and rates by the seconds since the launch, or the finding.
 */
export function prepareRigidRound(props: {
  readonly shape: IAutoMovieMotionRigidShapeRound | IAutoMovieMotionRigidShapeUpright;
  readonly from: IAutoMovieRigidTransform;
  readonly velocity: IAutoMovieVector3;
  readonly spin: IAutoMovieVector3 | undefined;
  readonly gravity: IAutoMovieVector3;
  readonly planes: readonly IAutoMovieMotionSupportPlane[];
  readonly horizon: number;
  readonly location: IAutoMovieErrorLocation;
}): MovementResult<IRigidTrack> {
  const { shape, from, velocity, spin, gravity, planes, horizon, location } = props;
  const round: IAutoMovieMotionRigidShapeRound | undefined =
    shape.type === "round" ? shape : undefined;
  const radius: number = round?.radius ?? 0;
  const still: IAutoMovieVector3 = AutoMovieCoreVector3.create();
  const normals: IAutoMovieVector3[] = planes.map((plane) =>
    AutoMovieCoreVector3.normalize(plane.normal),
  );
  for (const [i, plane] of planes.entries()) {
    const height: number = AutoMovieCoreVector3.dot(
      AutoMovieCoreVector3.subtract(from.position, plane.point),
      normals[i]!,
    );
    if (height < radius - AutoMovieCoreFilmTolerance.RIGID)
      return refuseMovement(
        {
          kind: "physics",
          path: `$input.planes[${i}]`,
          value: height,
          feasible: { kind: "range", minimum: radius, maximum: null, unit: "m" },
          expected: "a plane the body starts clear of",
          reason: `The body starts ${radius - height} m inside the plane.`,
          fix: "Start the body clear of the plane, or move the plane.",
          location,
        },
        null,
      );
  }
  const colliders: IAutoMovieProjectileFirstContact.ICollider[] = planes.map(
    (plane, i) =>
      AutoMovieCorePhysicalProjectile.planeCollider(`${i}`, plane.point, plane.normal),
  );
  const down: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(gravity);
  const level: number = Math.cos(
    AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * AutoMovieCoreQuaternion.DEG2RAD,
  );

  const segments: ISegment[] = [];
  let projectile: IAutoMovieProjectile = { origin: from.position, velocity, gravity };
  let base: number = 0;
  let rotation: IAutoMovieQuaternion = from.rotation;
  let turning: IAutoMovieVector3 = round === undefined ? still : (spin ?? still);
  let departing: string | undefined;
  let pending: IAutoMovieHit | undefined;
  let unmoved: number = 0;
  for (;;) {
    const hit: IAutoMovieHit | null = pending ?? search();
    pending = undefined;
    const turn: (elapsed: number) => IAutoMovieQuaternion = prepareTurn(rotation, turning);
    segments.push(flying(base, projectile, turn, turning));
    if (hit === null) break;

    // Each plane can be resolved once at one second; more is a loop.
    unmoved = hit.time === 0 ? unmoved + 1 : 0;
    if (unmoved > planes.length)
      return refuseMovement(
        {
          kind: "temporal",
          path: "$input.planes",
          value: base,
          expected: "contacts that let the body move on",
          reason: `The body's contacts at ${base} s after it is let go never let it move on.`,
          fix: "Move the planes apart, or start the body clear of them.",
          location,
        },
        null,
      );
    const index: number = Number(hit.collider);
    const plane: IAutoMovieMotionSupportPlane = planes[index]!;
    const normal: IAutoMovieVector3 = normals[index]!;
    const before: IAutoMovieProjectileState = AutoMovieCoreAir.prepareProjectile(
      projectile,
    )(hit.time);
    const time: number = base + hit.time;
    rotation = turn(hit.time);
    if (round !== undefined && spin === undefined && time === 0)
      turning = AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.cross(normal, before.velocity),
        1 / radius,
      );

    const restitution: number = plane.restitution ?? 0;
    let outcome: IAutoMovieProjectileContinue.IOutcome;
    if (plane.friction === undefined) outcome = { kind: "stick", depth: 0 };
    else if (round !== undefined)
      outcome = {
        kind: "bounce",
        restitution,
        friction: plane.friction,
        ball: { radius, gyration: round.gyration, spin: turning },
        roll: { radius, resistance: plane.resistance ?? 0 },
      };
    else if (restitution > 0)
      return refuseMovement(
        {
          kind: "type",
          path: `$input.planes[${index}].restitution`,
          value: restitution,
          expected: "no restitution under a body that only slides",
          reason: "The compiler has no service yet for an upright body that bounces.",
          fix: "Give the body a round shape, or leave out the plane's restitution.",
          location,
        },
        null,
      );
    else if (AutoMovieCoreVector3.dot(gravity, normal) > 0)
      return refuseMovement(
        {
          kind: "physics",
          path: `$input.planes[${index}].normal`,
          value: plane.normal,
          expected: "a plane gravity presses the body onto",
          reason: "An upright body cannot slide on a plane gravity pulls it from.",
          fix: "Leave out the plane's friction, or turn its normal against gravity.",
          location,
        },
        null,
      );
    else outcome = { kind: "roll", resistance: plane.friction };
    const next: IAutoMovieProjectileContinue.ISegment =
      AutoMovieCorePhysicalProjectile.prepareContinueFlight(projectile, outcome)(hit);

    if (next.kind === "rest") {
      segments.push(resting(time, next.position, rotation));
      break;
    }
    if (next.kind === "flight") {
      projectile = next.projectile;
      base = time;
      turning = next.spin ?? turning;
      departing = hit.collider;
      continue;
    }

    if (AutoMovieCoreVector3.dot(normal, down) > -level)
      return refuseMovement(
        {
          kind: "type",
          path: `$input.planes[${index}].normal`,
          value: plane.normal,
          expected: "a level plane under a rolling or sliding body",
          reason: "The compiler has no service yet for a body rolling or sliding on a slope.",
          fix: "Level the plane, its normal against gravity.",
          location,
        },
        null,
      );
    const read: (t: number) => IAutoMovieProjectileState =
      AutoMovieCorePhysicalProjectile.prepareContinued(next);
    const speed: number = AutoMovieCoreVector3.length(next.velocity);
    const heading: IAutoMovieVector3 =
      speed === 0 ? still : AutoMovieCoreVector3.scale(next.velocity, 1 / speed);
    const rolling: ISegment = rollingOn(
      time,
      base,
      next,
      read,
      heading,
      normal,
      rotation,
    );
    segments.push(rolling);
    const until: number = Math.min(base + next.end, horizon);
    if (speed === 0 || !(until > time)) break;
    const along: IAutoMovieProjectile = {
      origin: next.origin,
      velocity: next.velocity,
      gravity: AutoMovieCoreVector3.scale(heading, -next.deceleration),
    };
    const met: IAutoMovieHit | null = AutoMovieCorePhysicalProjectile.firstContact(
      along,
      colliders.filter((collider) => collider.id !== hit.collider),
      { start: 0, end: until - time },
      { radius, thickness: Infinity },
    );
    if (met === null) break;
    const state: IAutoMovieMotionFrameSample = rolling.at(time + met.time);
    projectile = {
      origin: state.transform.position,
      velocity: state.velocity,
      gravity,
    };
    rotation = state.transform.rotation;
    turning = state.angularVelocity;
    base = time + met.time;
    pending = { ...met, time: 0 };
    departing = undefined;
  }

  return {
    success: true,
    value: {
      instants: [],
      at: (elapsed: number): IAutoMovieMotionFrameSample => {
        let low: number = 0;
        let high: number = segments.length - 1;
        while (low < high) {
          const middle: number = (low + high + 1) >> 1;
          if (segments[middle]!.start <= elapsed) low = middle;
          else high = middle - 1;
        }
        const segment: ISegment = segments[low]!;
        return segment.at(Math.max(elapsed, segment.start));
      },
    },
  };

  function search(): IAutoMovieHit | null {
    if (!(base < horizon)) return null;
    const find = (leaving: string | undefined): IAutoMovieHit | null =>
      AutoMovieCorePhysicalProjectile.firstContact(
        projectile,
        colliders,
        { start: 0, end: horizon - base },
        {
          radius,
          thickness: Infinity,
          ...(leaving === undefined ? {} : { departing: leaving }),
        },
      );
    const hit: IAutoMovieHit | null = find(departing);
    // A plane the body starts on and leaves is no contact.
    if (
      hit !== null &&
      hit.time === 0 &&
      hit.collider !== departing &&
      AutoMovieCoreVector3.dot(projectile.velocity, normals[Number(hit.collider)]!) > 0
    )
      return find(hit.collider);
    return hit;
  }

  function prepareTurn(
    start: IAutoMovieQuaternion,
    rate: IAutoMovieVector3,
  ): (elapsed: number) => IAutoMovieQuaternion {
    const speed: number = AutoMovieCoreVector3.length(rate);
    if (speed === 0) return (): IAutoMovieQuaternion => start;
    const about: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareAxisAngle(rate);
    return (elapsed: number): IAutoMovieQuaternion =>
      AutoMovieCoreQuaternion.multiply(
        about((speed * elapsed) / AutoMovieCoreQuaternion.DEG2RAD),
        start,
      );
  }

  function flying(
    start: number,
    launch: IAutoMovieProjectile,
    turn: (elapsed: number) => IAutoMovieQuaternion,
    rate: IAutoMovieVector3,
  ): ISegment {
    const state: (t: number) => IAutoMovieProjectileState =
      AutoMovieCoreAir.prepareProjectile(launch);
    return {
      start,
      at: (elapsed: number): IAutoMovieMotionFrameSample => {
        const moved: IAutoMovieProjectileState = state(elapsed - start);
        return {
          transform: { position: moved.position, rotation: turn(elapsed - start) },
          velocity: moved.velocity,
          angularVelocity: rate,
          acceleration: launch.gravity,
        };
      },
    };
  }

  function rollingOn(
    start: number,
    clock: number,
    roll: Extract<IAutoMovieProjectileContinue.ISegment, { kind: "roll" }>,
    read: (t: number) => IAutoMovieProjectileState,
    heading: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    held: IAutoMovieQuaternion,
  ): ISegment {
    const about: ((degrees: number) => IAutoMovieQuaternion) | undefined =
      round === undefined || AutoMovieCoreVector3.length(heading) === 0
        ? undefined
        : AutoMovieCoreQuaternion.prepareAxisAngle(
            AutoMovieCoreVector3.cross(normal, heading),
          );
    return {
      start,
      at: (elapsed: number): IAutoMovieMotionFrameSample => {
        const moved: IAutoMovieProjectileState = read(elapsed - clock);
        const moving: boolean = AutoMovieCoreVector3.length(moved.velocity) > 0;
        return {
          transform: {
            position: moved.position,
            rotation:
              about === undefined
                ? held
                : AutoMovieCoreQuaternion.multiply(
                    about(
                      AutoMovieCoreVector3.dot(
                        AutoMovieCoreVector3.subtract(moved.position, roll.origin),
                        heading,
                      ) /
                        radius /
                        AutoMovieCoreQuaternion.DEG2RAD,
                    ),
                    held,
                  ),
          },
          velocity: moved.velocity,
          angularVelocity:
            round === undefined
              ? still
              : AutoMovieCoreVector3.scale(
                  AutoMovieCoreVector3.cross(normal, moved.velocity),
                  1 / radius,
                ),
          acceleration: moving
            ? AutoMovieCoreVector3.scale(heading, -roll.deceleration)
            : still,
        };
      },
    };
  }

  function resting(
    start: number,
    position: IAutoMovieVector3,
    held: IAutoMovieQuaternion,
  ): ISegment {
    const rest: IAutoMovieMotionFrameSample = {
      transform: { position, rotation: held },
      velocity: still,
      angularVelocity: still,
      acceleration: still,
    };
    return { start, at: (): IAutoMovieMotionFrameSample => rest };
  }
}
