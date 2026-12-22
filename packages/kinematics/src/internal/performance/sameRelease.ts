import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { crossing } from "../audit/crossing";
import type { IInterceptBinding } from "../human-intercept/IInterceptBinding";
import type { IClockFacts } from "./IClockFacts";

/**
 * Whether a launch still brings the prop to the meeting that was placed by an
 * earlier evaluation of it.
 *
 * The earlier one ends with the throwing action, so the body of the thrower may
 * lead into what follows only in the later one. The hands of the receiver follow
 * the later flight. What rests on the earlier one is the time of the meeting and
 * how the prop is turned, and each may differ by what film allows at a contact
 * site.
 */
export function sameRelease(
  known: NonNullable<IClockFacts["releases"]>[number],
  event: Reader.IInteraction,
  launch: Launch,
  { part, clock }: Pick<IInterceptBinding, "part" | "clock">,
): boolean {
  const { launch: original } = known;
  if (known.event.id !== event.id || known.event.actionIndex !== event.actionIndex ||
      known.event.actor !== event.actor || known.event.filmSecond !== event.filmSecond ||
      original.time !== launch.time || original.prop !== launch.prop ||
      !original.rotation || !launch.rotation || !original.sphere || !launch.sphere ||
      original.sphere.radius !== launch.sphere.radius || !V.equals(original.sphere.centre, launch.sphere.centre) ||
      !(Q.angle(original.rotation, launch.rotation) <= Tolerance.FILM_SITE_ATTITUDE * Q.DEG2RAD)) return false;
  const { after } = part.props;
  // A delay is counted from the release, which has not moved.
  if (after === undefined || typeof after === "number") return true;
  const { velocity } = launch;
  const delay: number | null = crossing(
    Rigid.preparePoint({ position: launch.point, rotation: launch.rotation })(launch.sphere.centre), velocity, after.point);
  return delay !== null &&
    Math.abs(event.filmSecond + delay - clock.caught) * Math.hypot(velocity.x, velocity.z) <= Tolerance.FILM_SITE;
}
