import {
  AutoMovieCoreAir,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCorePhysicalProjectile,
  AutoMovieCoreVector3,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type {
  IAutoMovieMotionFlightPlane,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FLIGHT_CONTACT } from "./FLIGHT_CONTACT";
import type { IFlightImpact } from "./IFlightImpact";
import type { IFlightLaunch } from "./IFlightLaunch";
import { boundFlightVelocity } from "./boundFlightVelocity";
import { flightError } from "./flightError";
import { readFlightVector } from "./readFlightVector";

/** Find a ball's first contact in the frame translating with the practice surface. */
export function compileFlightImpact(
  launch: IFlightLaunch,
  plane: IAutoMovieMotionFlightPlane,
): IAutoMovieResult<
  IFlightImpact | null,
  IAutoMovieCoreKernelError<AutoMovieCorePhysicalProjectile.PlaneContactRefusal>,
  null
> {
  const errors: IAutoMovieCoreKernelError<AutoMovieCorePhysicalProjectile.PlaneContactRefusal>[] = [];
  const id: string = plane.id;
  if (id.length === 0)
    errors.push(flightError("shape", "id", id.length, "Give the support a nonempty identity."));
  const anchor: IAutoMovieVector3 = readFlightVector(
    plane.point,
    "point",
    "shape",
    errors,
  );
  const direction: IAutoMovieVector3 = readFlightVector(
    plane.normal,
    "normal",
    "shape",
    errors,
  );
  const magnitude: number = AutoMovieCoreVector3.length(direction);
  if (magnitude === 0 || magnitude === Infinity)
    errors.push(flightError("shape", "normal", magnitude, "Give the plane a unit outward normal."));
  const surface: IAutoMovieVector3 = readFlightVector(
    plane.velocity,
    "velocity",
    "shape",
    errors,
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  const collider: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieCorePhysicalProjectile.planeCollider(id, anchor, direction);
  const normal: IAutoMovieVector3 = collider.plane!.normal;
  const fixed: boolean = surface.x === 0 && surface.y === 0 && surface.z === 0;

  function unresolved(axis: string, value: number): IAutoMovieResult.IFailure<
    null,
    IAutoMovieCoreKernelError<"resolution">
  > {
    return {
      success: false,
      value: null,
      errors: [
        flightError(
          "resolution",
          axis,
          value,
          "Use a flight and surface motion with a representable first contact.",
        ),
      ],
    };
  }

  function query(
    velocity: IAutoMovieVector3,
  ): ReturnType<typeof AutoMovieCorePhysicalProjectile.firstPlaneContact> {
    const speed: number = AutoMovieCoreVector3.length(velocity);
    if (!Number.isFinite(speed)) return unresolved("relativeSpeed", speed);
    return AutoMovieCorePhysicalProjectile.firstPlaneContact(
      fixed
        ? launch
        : {
            ...launch,
            velocity,
            at: AutoMovieCoreAir.prepareProjectile({
              origin: launch.origin,
              velocity,
              gravity: launch.gravity,
            }),
          },
      [collider],
      { window: launch.interval, includeEnd: true },
    );
  }

  const bounds: ReturnType<typeof boundFlightVelocity> | undefined = fixed
    ? undefined
    : boundFlightVelocity(launch.velocity, surface, normal);
  const first: ReturnType<typeof query> = query(bounds?.[0] ?? launch.velocity);
  if (!first.success) return first;
  if (first.value === null) return { success: true, value: null };
  let contact: AutoMovieCorePhysicalProjectile.IPlaneContact = first.value;
  const upper: IAutoMovieVector3 | undefined = bounds?.[1];
  if (upper !== undefined && contact.time > 0) {
    const last: ReturnType<typeof query> = query(upper);
    if (!last.success) return last;
    if (last.value === null || last.value.type !== contact.type)
      return unresolved("contact.elapsed", contact.time);
    contact = last.value;
  }

  const start: number = launch.placement.offset;
  let time: number = contact.time === launch.interval.end
    ? launch.closing
    : start + contact.time;
  // An inward hit must not be published at a film sample preceding entry.
  if (time - start < contact.time)
    time = AutoMovieCoreMath.adjacentFloat64(time, true);
  const elapsed: number = time - start;
  if (time > launch.closing || elapsed < contact.time ||
      (contact.time > 0 &&
        contact.time < launch.interval.end &&
        time === launch.closing))
    return unresolved("contact.time", time);

  const before: IAutoMovieProjectileState = fixed && elapsed === contact.time
    ? contact.before
    : launch.at(elapsed);
  const point: IAutoMovieVector3 = fixed
    ? collider.plane!.point
    : AutoMovieCoreVector3.addScaled(collider.plane!.point, surface, elapsed);
  const height: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(before.position, point),
    normal,
  );
  if (!Number.isFinite(height) || height > launch.radius ||
      (contact.type !== "overlap" &&
        (height <= 0 ||
          launch.radius - height > AutoMovieCoreFilmTolerance.REFINEMENT)))
    return unresolved("contact.height", height);
  const value: IFlightImpact = {
    [FLIGHT_CONTACT]: launch,
    surface,
    time,
    before,
    type: contact.type,
    id: contact.id,
    normal,
    point: AutoMovieCoreVector3.addScaled(before.position, normal, -height),
  };
  Object.defineProperty(value, FLIGHT_CONTACT, {
    enumerable: false,
    writable: false,
  });
  return { success: true, value };
}
