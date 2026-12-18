import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreMath,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPoseBones } from "../body/readPoseBones";
import { prepareHumanLowestSole } from "../../foot-support/prepareHumanLowestSole";
import { admitMotionRange } from "../diagnostics/admitMotionRange";
import { refuseMotion } from "../diagnostics/refuseMotion";
import { withStageWarnings } from "../diagnostics/withStageWarnings";
import { readScaledPhaseLength } from "../../phase-clock/readScaledPhaseLength";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import type { IFlightCoursePush } from "./IFlightCoursePush";
import type { IFlightCourseRead } from "./IFlightCourseRead";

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
  const read: ReturnType<typeof readCourse> = readCourse(context, course, path);
  if (!read.success) return read;
  const geometry: IFlightCourseRead = read.value;
  return withStageWarnings({
    success: true,
    value: {
      seconds: geometry.seconds,
      velocity: (lead: number): IAutoMovieVector3 =>
        geometry.travelEntered
          ? { x: geometry.entered.x, y: geometry.w, z: geometry.entered.z }
          : {
              x: geometry.level.x / (geometry.seconds + lead),
              y: geometry.w,
              z: geometry.level.z / (geometry.seconds + lead),
            },
    },
  }, read);
}

/**
 * Solve a course's launch for a two-foot push, using the release the push
 * raises above the entered root.
 *
 * The course is measured from the point it states at the action's start. A
 * `support` point stays on the support while the push raises the root; a body
 * point rises with the root. The apex course keeps its highest point `apex`
 * above the stated start, so a raised release launches with the vertical speed
 * that reaches that apex and the flight lasts until it falls onto `end`; the
 * timed course keeps `duration`, launching from the raised release.
 *
 * @param path The launch's axis in the authoring tree, for refusals.
 * @param lead The push's level lead seconds (`propulsion / JUMP_PUSH_SPEED_LIMIT`).
 * @param span The shorter hip-to-ankle span at the entered stance, metres.
 * @param lift The heel rise's lift at the entered feet, metres.
 */
export function prepareFlightCoursePush(
  context: IAutoMovieMotionHumanActionContext,
  course: IAutoMovieMotionHumanFlightCourse,
  path: string,
  lead: number,
  span: number,
  lift: number,
): IAutoMovieResult<IFlightCoursePush, IAutoMovieMotionError, null> {
  const read: ReturnType<typeof readCourse> = readCourse(context, course, path);
  if (!read.success) return read;
  const geometry: IFlightCourseRead = read.value;
  const g: number = geometry.gravity;
  const support: boolean = course.start === "support";
  const raisedAt = (ahead: number): number =>
    lift - span + Math.sqrt(span * span - ahead * ahead);
  const solve = (): IAutoMovieResult<IFlightCoursePush, IAutoMovieMotionError, null> => {
    if (!(lead > 0))
      return refuseMotion({
        kind: "parameter",
        axis: path,
        value: lead,
        reason: "a push's lead must be positive",
        fix: "give the push a positive propulsion time",
      }, context.offset);
    if (geometry.travelEntered) {
      const speed: number = Math.hypot(geometry.entered.x, geometry.entered.z);
      const checked: ReturnType<typeof checkLeaning> = checkLeaning(speed);
      if (!checked.success) return checked;
      const ahead: number = speed * lead;
      const raised: number = raisedAt(ahead);
      const vertical: ReturnType<typeof verticalLaunch> = verticalLaunch(raised);
      if (!vertical.success) return vertical;
      return {
        success: true,
        value: {
          velocity: { x: geometry.entered.x, y: vertical.value, z: geometry.entered.z },
          ahead,
          raised,
        },
      };
    }
    if (geometry.duration !== undefined) {
      const speed: number = geometry.travel / (geometry.duration + lead);
      const checked: ReturnType<typeof checkLeaning> = checkLeaning(speed);
      if (!checked.success) return checked;
      const ahead: number = speed * lead;
      const raised: number = raisedAt(ahead);
      const delta: number = support ? 0 : raised;
      const w: number = (geometry.rise - delta) / geometry.duration + (g * geometry.duration) / 2;
      return {
        success: true,
        value: {
          velocity: {
            x: geometry.level.x / (geometry.duration + lead),
            y: w,
            z: geometry.level.z / (geometry.duration + lead),
          },
          ahead,
          raised,
        },
      };
    }
    const height: number = geometry.apexHeight!;
    if (geometry.travel === 0) {
      const ahead: number = 0;
      const raised: number = raisedAt(ahead);
      const vertical: ReturnType<typeof verticalLaunch> = verticalLaunch(raised);
      if (!vertical.success) return vertical;
      return {
        success: true,
        value: { velocity: { x: 0, y: vertical.value, z: 0 }, ahead, raised },
      };
    }
    if (support) {
      const speed: number = geometry.travel / (geometry.seconds + lead);
      const checked: ReturnType<typeof checkLeaning> = checkLeaning(speed);
      if (!checked.success) return checked;
      const ahead: number = speed * lead;
      const raised: number = raisedAt(ahead);
      const vertical: ReturnType<typeof verticalLaunch> = verticalLaunch(raised);
      if (!vertical.success) return vertical;
      return {
        success: true,
        value: {
          velocity: {
            x: (geometry.level.x / geometry.travel) * speed,
            y: vertical.value,
            z: (geometry.level.z / geometry.travel) * speed,
          },
          ahead,
          raised,
        },
      };
    }
    const descending: number = Math.sqrt((2 * (height - geometry.rise)) / g);
    const flightSeconds = (speed: number): number => {
      const raised: number = raisedAt(speed * lead);
      return Math.sqrt((2 * Math.max(0, height - raised)) / g) + descending;
    };
    const miss = (speed: number): number => speed * (lead + flightSeconds(speed)) - geometry.travel;
    let low: number = 0;
    if (!(height > lift)) {
      const t: number = height - lift + span;
      if (!(t > 0 && t < span))
        return refuseMotion({
          kind: "reach",
          axis: `${path}.apex`,
          value: height,
          feasible: { kind: "range", minimum: lift, maximum: null, unit: "m", open: "minimum" },
          reason: `the release lifts the root to ${lift.toFixed(3)} m and the push lowers it no further than ${(lift - span).toFixed(3)} m above its start`,
          fix: "raise the apex or land the body lower",
        }, context.offset);
      low = Math.sqrt(span * span - t * t) / lead;
    }
    const high: number = span / lead;
    const atLow: number = miss(low);
    const atHigh: number = miss(high);
    let speed: number;
    if (atLow === 0) speed = low;
    else if (atHigh === 0) speed = high;
    else if (atLow < 0 && atHigh > 0)
      speed = AutoMovieCoreMath.bracketedRoot(
        miss,
        low,
        high,
        AutoMovieCoreFilmTolerance.REFINEMENT,
      );
    else
      return refuseMotion({
        kind: "reach",
        axis: path,
        value: geometry.travel,
        feasible: {
          kind: "range",
          minimum: Math.min(low * (lead + flightSeconds(low)), high * (lead + flightSeconds(high))),
          maximum: Math.max(low * (lead + flightSeconds(low)), high * (lead + flightSeconds(high))),
          unit: "m",
        },
        reason: "no launch speed within the push's legs carries the course to its end",
        fix: "move the course end within the push's reach or change its apex",
      }, context.offset);
    const checked: ReturnType<typeof checkLeaning> = checkLeaning(speed);
    if (!checked.success) return checked;
    const ahead: number = speed * lead;
    const raised: number = raisedAt(ahead);
    const w: number = Math.sqrt((2 * g * (height - raised)));
    return {
      success: true,
      value: {
        velocity: {
          x: (geometry.level.x / geometry.travel) * speed,
          y: w,
          z: (geometry.level.z / geometry.travel) * speed,
        },
        ahead,
        raised,
      },
    };

    function checkLeaning(
      speed: number,
    ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
      return admitMotionRange(path, speed, {
        kind: "range",
        minimum: 0,
        maximum: span / lead,
        unit: "m/s",
      });
    }

    function verticalLaunch(
      raised: number,
    ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
      const delta: number = support ? 0 : raised;
      if (geometry.duration !== undefined)
        return {
          success: true,
          value: (geometry.rise - delta) / geometry.duration + (g * geometry.duration) / 2,
        };
      const height: number = geometry.apexHeight!;
      if (!(height > delta))
        return refuseMotion({
          kind: "reach",
          axis: `${path}.apex`,
          value: height,
          feasible: { kind: "range", minimum: delta, maximum: null, unit: "m", open: "minimum" },
          reason: `the push releases the body ${delta.toFixed(3)} m above its start, at or above the declared apex ${height.toFixed(3)} m`,
          fix: "raise the apex or lower the release",
        }, context.offset);
      return {
        success: true,
        value: support ? geometry.w : Math.sqrt(2 * g * (height - delta)),
      };
    }
  };
  const solved: ReturnType<typeof solve> = solve();
  return withStageWarnings(solved, read);
}

/** Read and validate a course's points, travel and nominal no-push launch. */
function readCourse(
  context: IAutoMovieMotionHumanActionContext,
  course: IAutoMovieMotionHumanFlightCourse,
  path: string,
): IAutoMovieResult<IFlightCourseRead, IAutoMovieMotionError, null> {
  const gravity: number = AutoMovieCoreGravity.STANDARD;
  if ((course.apex === undefined) === (course.duration === undefined))
    return refuseMotion({
      kind: "parameter",
      axis: `${path}.apex`,
      value: course.apex,
      reason: "a course gives exactly one of its apex and its duration",
      fix: "give the apex or the duration, not both or neither",
    }, context.offset);
  if (course.travel !== undefined && course.end !== undefined)
    return refuseMotion({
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
              readPoseBones(context.body)(context.entry.pose),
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
  if (!to.success) return withStageWarnings(to, from);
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
        ? admitMotionRange(`${path}.duration`, course.duration, {
            kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
          })
        : readScaledPhaseLength(context, `${path}.duration`, course.duration);
    if (!timed.success) return withStageWarnings(timed, from, to);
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
    const admitted = admitMotionRange(`${path}.apex`, height, {
      kind: "range",
      minimum: Math.max(0, rise),
      maximum: null,
      unit: "m",
      open: "minimum",
    });
    if (!admitted.success) return withStageWarnings(admitted, from, to);
    w = Math.sqrt(2 * gravity * height);
    seconds = w / gravity + Math.sqrt((2 * (height - rise)) / gravity);
    apexHeight = height;
  }
  return withStageWarnings({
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
