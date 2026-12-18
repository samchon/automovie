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
import type { IFlightCourseRead } from "./IFlightCourseRead";

/** Read and validate a course's points, travel and nominal no-push launch. */
export function readFlightCourse(
  context: IAutoMovieMotionHumanActionContext,
  course: IAutoMovieMotionHumanFlightCourse,
  path: string,
): IAutoMovieResult<IFlightCourseRead, IAutoMovieMotionError, null> {
  const gravity: number = AutoMovieCoreGravity.STANDARD;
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
  const entered: IAutoMovieVector3 = context.entry.velocity.linear;
  let w: number;
  let seconds: number;
  let apexHeight: number | undefined;
  let duration: number | undefined;
  if (course.duration !== undefined) {
    const timed: IAutoMovieResult<number, IAutoMovieMotionError, null> =
      typeof course.duration === "number"
        ? admitHumanNumericRange(`${path}.duration`, course.duration, {
            kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
          })
        : readScaledPhaseLength(context, `${path}.duration`, course.duration);
    if (!timed.success) return withContactWarnings(timed, from, to);
    const T: number = timed.value;
    w = rise / T + (gravity * T) / 2;
    seconds = T;
    duration = T;
  } else {
    const { measure } = context.body;
    const apex: NonNullable<IAutoMovieMotionHumanFlightCourse["apex"]> = course.apex!;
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
    if (!admitted.success) return withContactWarnings(admitted, from, to);
    w = Math.sqrt(2 * gravity * height);
    seconds = w / gravity + Math.sqrt((2 * (height - rise)) / gravity);
    apexHeight = height;
  }
  return withContactWarnings({
    success: true,
    value: {
      gravity,
      from: from.value,
      to: to.value,
      rise,
      level,
      travel,
      entered,
      travelEntered: course.travel === "entered",
      w,
      seconds,
      ...(apexHeight === undefined ? {} : { apexHeight }),
      ...(duration === undefined ? {} : { duration }),
    },
  }, from, to);

  function point(
    target: Exclude<IAutoMovieMotionHumanFlightCourse["start"], "support" | undefined>,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const read: ReturnType<ReturnType<typeof prepareReferenceFrameAt>> =
      prepareReferenceFrameAt(context, { target })(0);
    return read.success ? { ...read, value: read.value.position } : read;
  }
}
