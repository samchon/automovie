import { AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { crossing } from "../audit/crossing";
import type { IClockFacts } from "../performance/IClockFacts";
import type { IInterceptBinding } from "./IInterceptBinding";

/**
 * When a receiver meets the prop of a launch as it is played.
 *
 * The receiver was placed by an earlier evaluation of the launch, which ends
 * with the throwing action. The body of the thrower may lead into what follows
 * only in the later one, and that can change the launch. A stated delay counts
 * from the release, which has not moved. A stated crossing is where the prop of
 * this launch crosses, so its time follows the launch. Place, velocity and
 * attitude are those of the played launch, whatever they were before, and no
 * difference between the two is allowed for.
 *
 * @returns The film second, or null where this is not the throw that the
 *   receiver was placed for, or where its crossing leaves no approach or no give.
 */
export function playedMeeting(
  known: NonNullable<IClockFacts["releases"]>[number],
  event: Reader.IInteraction,
  launch: Launch,
  { part, clock, start }: Pick<IInterceptBinding, "part" | "clock" | "start">,
): number | null {
  const { launch: original } = known;
  if (known.event.id !== event.id || known.event.actionIndex !== event.actionIndex ||
      known.event.actor !== event.actor || known.event.filmSecond !== event.filmSecond ||
      original.time !== launch.time || original.prop !== launch.prop ||
      !launch.rotation || !original.sphere || !launch.sphere ||
      original.sphere.radius !== launch.sphere.radius || !V.equals(original.sphere.centre, launch.sphere.centre)) return null;
  const { after } = part.props;
  if (after === undefined || typeof after === "number") return clock.caught;
  const delay: number | null = crossing(
    Rigid.preparePoint({ position: launch.point, rotation: launch.rotation })(launch.sphere.centre), launch.velocity, after.point);
  if (delay === null) return null;
  const caught: number = event.filmSecond + delay;
  return start < caught && caught < clock.secured ? caught : null;
}
