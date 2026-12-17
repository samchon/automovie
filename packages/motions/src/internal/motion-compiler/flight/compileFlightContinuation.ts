import {
  AutoMovieCorePhysicalProjectile,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionBallistic,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type {
  IAutoMovieMotionFlightBounce,
  IAutoMovieMotionFlightContinuation,
  IAutoMovieProjectileContinue,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FLIGHT_CONTACT } from "./FLIGHT_CONTACT";
import type { IFlightImpact } from "./IFlightImpact";
import type { IFlightLaunch } from "./IFlightLaunch";
import { compileFlightLaunch } from "./compileFlightLaunch";
import { flightError } from "./flightError";
import { projectFlightLaunch } from "./projectFlightLaunch";

/** Apply one spherical impulse, ending the free arc by the next contact. */
export function compileFlightContinuation(
  impact: IFlightImpact,
  bounce: IAutoMovieMotionFlightBounce,
): IAutoMovieResult<
  IAutoMovieMotionFlightContinuation,
  IAutoMovieCoreKernelError<AutoMovieCoreMotionBallistic.FlightLegRefusal | "departure" | "response">,
  null
> {
  const { restitution, friction, gyration }: IAutoMovieMotionFlightBounce = bounce;
  const errors: IAutoMovieCoreKernelError<"response">[] = [];
  if (!(restitution >= 0 && restitution <= 1))
    errors.push(flightError("response", "restitution", restitution, "Use restitution in [0, 1]."));
  if (!(friction >= 0 && friction < Infinity))
    errors.push(flightError("response", "friction", friction, "Use finite nonnegative friction."));
  // Averaging r^2 sin^2(theta) over a sphere gives 2 r^2 / 3. Placing all
  // mass on the outer shell maximizes this moment at fixed mass and radius.
  if (!(gyration > 0 && gyration <= 2 / 3))
    errors.push(flightError("response", "gyration", gyration, "Use a spherical inertia ratio in (0, 2/3]."));
  if (errors.length !== 0) return { success: false, value: null, errors };

  const { normal, before, surface, time }: IFlightImpact = impact;
  if (!Object.hasOwn(impact, FLIGHT_CONTACT))
    return {
      success: false,
      value: null,
      errors: [flightError("departure", "impact", time,
        "Use the original contact witnessed by this launch.")],
    };
  const launch: IFlightLaunch = impact[FLIGHT_CONTACT];
  const approach: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(before.velocity, surface),
    normal,
  );
  if (impact.type === "overlap" || impact.type === "tangent" || !(approach < 0))
    return {
      success: false,
      value: null,
      errors: [flightError("departure", "impact", time,
        "Bounce only at an entering contact without initial penetration.")],
    };
  const segment: IAutoMovieProjectileContinue.ISegment =
    AutoMovieCorePhysicalProjectile.prepareContinueFlight(
      { origin: before.position, velocity: before.velocity, gravity: launch.gravity },
      { kind: "bounce", restitution, friction, surface, ball: { radius: launch.radius, gyration } },
    )({ time: 0, point: impact.point, normal, collider: impact.id });
  if (segment.kind !== "flight" || segment.spin === undefined)
    throw new Error("A spherical bounce without rolling must launch a spinning flight.");

  const velocity: IAutoMovieVector3 = segment.projectile.velocity;
  const opening: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(velocity, surface),
    normal,
  );
  const pull: number = -AutoMovieCoreVector3.dot(launch.gravity, normal);
  // The signed separation after the impulse is s * (opening - pull * s / 2).
  const end: number = pull > 0
    ? Math.min(launch.closing, time + 2 * (opening / pull))
    : launch.closing;
  if (!Number.isFinite(opening) || !Number.isFinite(AutoMovieCoreVector3.length(segment.spin)) ||
      opening < 0 || ((restitution === 0 || opening === 0) && pull >= 0) ||
      (end <= time && time < launch.closing))
    return {
      success: false,
      value: null,
      errors: [flightError("departure", "impact", time,
        "Choose a representable outgoing arc that separates from the surface.")],
    };

  const next: ReturnType<typeof compileFlightLaunch> = compileFlightLaunch({
    origin: before.position,
    velocity,
    gravity: launch.gravity,
    radius: launch.radius,
    scope: { start: time, end },
  });
  if (!next.success) return next;
  return {
    success: true,
    value: {
      ...projectFlightLaunch(next.value),
      after: next.value.at(0),
      spin: segment.spin,
    },
  };
}
