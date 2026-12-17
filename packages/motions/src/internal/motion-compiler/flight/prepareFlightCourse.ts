import { AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanLowestSole } from "../../foot-support/prepareHumanLowestSole";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { readScaledPhaseLength } from "../../phase-clock/readScaledPhaseLength";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";

/**
 * Solve a course's launch, read at the action's start: the point rises to the
 * apex above `start` and comes down on `end`, or covers both in `duration`.
 *
 * OpenStax University Physics, volume 1, section 4.3: the rise `w = √(2 g h)`
 * to an apex `h`, the flight `T = w / g + √(2 (h - Δy) / g)` to a point `Δy`
 * above the start, or `w = Δy / T + g T / 2` for a given `T`. The level
 * velocity covers the level travel `d` over the flight and the push's share of
 * it, `d / (T + lead)`: a push that ends with level speed `u` after a
 * stationary-start quintic of `P` seconds has moved `u P / K` ahead, `K` its
 * speed limit (`JUMP_PUSH_SPEED_LIMIT`), so `lead = P / K`.
 *
 * @param path The course's axis in the authoring tree, for refusals.
 * @returns The course's seconds from `start` to `end`, and its launch
 *   velocity for a push lead in seconds (0 for none).
 */
export function prepareFlightCourse(
  context: IAutoMovieMotionHumanActionContext,
  course: IAutoMovieMotionHumanFlightCourse,
  path: string,
): IAutoMovieResult<
  { seconds: number; velocity: (lead: number) => IAutoMovieVector3 },
  IAutoMovieMotionError,
  null
> {
  const g: number = AutoMovieCoreGravity.STANDARD;
  if ((course.apex === undefined) === (course.duration === undefined))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.apex`,
      value: course.apex,
      reason: "a course gives exactly one of its apex and its duration",
      fix: "give the apex or the duration, not both or neither",
    }, context.offset);
  if (course.travel !== undefined && course.end !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.travel`,
      value: course.travel,
      reason: "a course that keeps the entered level velocity has no landing spot to reach",
      fix: "give either the end or the entered travel",
    }, context.offset);
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const from: ReturnType<typeof point> =
    course.start === "support"
      ? {
          success: true,
          value: {
            ...root,
            y: prepareHumanLowestSole(context.body)(
              preparePoseBones(context.body)(context.entry.pose),
            ).y,
          },
        }
      : course.start === undefined
        ? { success: true, value: root }
        : point(course.start);
  if (!from.success) return from;
  const to: ReturnType<typeof point> = course.end === undefined
    ? { success: true, value: from.value }
    : point(course.end);
  if (!to.success) return withContactWarnings(to, from);
  const rise: number = to.value.y - from.value.y;
  const level: IAutoMovieVector3 = {
    x: to.value.x - from.value.x,
    y: 0,
    z: to.value.z - from.value.z,
  };
  const travel: number = Math.hypot(level.x, level.z);
  const solved: IAutoMovieResult<{ w: number; seconds: number }, IAutoMovieMotionError, null> =
    course.duration !== undefined ? timed(course.duration) : lofted(course.apex!);
  if (!solved.success) return withContactWarnings(solved, from, to);
  const { w, seconds } = solved.value;
  const entered: IAutoMovieVector3 = context.entry.velocity.linear;
  return withContactWarnings({
    success: true,
    value: {
      seconds,
      velocity: (lead: number): IAutoMovieVector3 =>
        course.travel === "entered"
          ? { x: entered.x, y: w, z: entered.z }
          : {
              x: level.x / (seconds + lead),
              y: w,
              z: level.z / (seconds + lead),
            },
    },
  }, from, to);

  function point(
    target: Exclude<IAutoMovieMotionHumanFlightCourse["start"], "support" | undefined>,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const read: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
      prepareReferenceFrameAt(context, { target })(0);
    return read.success ? { ...read, value: read.value.position } : read;
  }

  function timed(
    duration: NonNullable<IAutoMovieMotionHumanFlightCourse["duration"]>,
  ): IAutoMovieResult<{ w: number; seconds: number }, IAutoMovieMotionError, null> {
    const seconds: IAutoMovieResult<number, IAutoMovieMotionError, null> =
      typeof duration === "number"
        ? admitHumanNumericRange(`${path}.duration`, duration, {
            kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
          })
        : readScaledPhaseLength(context, `${path}.duration`, duration);
    if (!seconds.success) return seconds;
    const T: number = seconds.value;
    return { success: true, value: { w: rise / T + (g * T) / 2, seconds: T } };
  }

  function lofted(
    apex: NonNullable<IAutoMovieMotionHumanFlightCourse["apex"]>,
  ): IAutoMovieResult<{ w: number; seconds: number }, IAutoMovieMotionError, null> {
    const { measure } = context.body;
    const height: number = typeof apex === "number"
      ? apex
      : apex.type === "leg-length"
        ? apex.share * (measure.thigh + measure.shank)
        : apex.hipHeight * measure.hipHeight + apex.share * travel;
    const admitted = admitHumanNumericRange(`${path}.apex`, height, {
      kind: "range",
      minimum: Math.max(0, rise),
      maximum: null,
      unit: "m",
      open: "minimum",
    });
    if (!admitted.success) return admitted;
    const w: number = Math.sqrt(2 * g * height);
    return {
      success: true,
      value: { w, seconds: w / g + Math.sqrt((2 * (height - rise)) / g) },
    };
  }
}
