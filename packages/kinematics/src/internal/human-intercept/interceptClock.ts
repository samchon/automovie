import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieResult,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { crossing } from "../audit/crossing";
import { motionFailure } from "../motion/motionFailure";
import type { IInterceptClock } from "./IInterceptClock";
import type { IInterceptRequest } from "./IInterceptRequest";

// The flight producer needs the closing instant before it searches for
// landings. Only the prepared incoming leg can confirm that the ball gets there.
export function interceptClock(
  event: Reader.IInteraction,
  launch: Launch,
  request: IInterceptRequest,
): IAutoMovieResult<IInterceptClock, Registry.IRelative<string>, null> {
  const { prop, after, against } = request.part.props;
  const { sphere, rotation, point } = launch;
  if (event.kind !== "release" || !event.velocity || event.actor !== against.performer || event.object !== prop ||
      launch.prop !== prop || (against.performer === request.performer &&
        against.action === request.action))
    return motionFailure("motion.intercept", "reference", prop, "an independent release from the named action",
      "The selected release cannot supply this interception.", ["against"]);
  if (!sphere || !rotation || sphere.radius <= 0)
    return motionFailure("motion.intercept", "reference", prop, "a posed sphere of measured radius",
      "The catch needs the collision surface in the release frame.", ["prop"]);
  if (after === undefined)
    return motionFailure("motion.intercept", "service", prop, "a delay or a crossing",
      "Earliest reachable interception needs a continuous reach solve.", ["after"]);
  const delay: number | null = typeof after === "number"
    ? after
    : crossing(
        Rigid.preparePoint({ position: point, rotation })(sphere.centre),
        event.velocity,
        after.point,
      );
  if (delay === null || delay <= 0)
    return motionFailure("motion.intercept", "timing", prop, "a positive delay on the launch trajectory",
      "The requested meeting is not ahead of the release.", ["after"]);
  const caught: number = event.filmSecond + delay;
  const approach: number = caught - request.start;
  const secured: number = caught + request.give;
  if (request.start < 0 || caught <= event.filmSecond || approach <= 0 ||
      secured <= caught || Math3.overflowsBinary64(secured))
    return motionFailure("motion.intercept", "timing", prop, "distinct release, catch and stop times",
      "The film clock cannot represent a positive approach and give.", ["after"]);
  return { success: true, value: { approach, caught, secured } };
}
