import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IFlightCoursePush } from "./IFlightCoursePush";
import type { IFlightCourseRead } from "./IFlightCourseRead";
import { readFlightCourse } from "./readFlightCourse";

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
  const read: ReturnType<typeof readFlightCourse> = readFlightCourse(
    context,
    course,
    path,
  );
  if (!read.success) return read;
  const geometry: IFlightCourseRead = read.value;
  const g: number = geometry.gravity;
  const support: boolean = course.start === "support";
  const raisedAt = (ahead: number): number =>
    lift - span + Math.sqrt(span * span - ahead * ahead);
  const solve = (): IAutoMovieResult<IFlightCoursePush, IAutoMovieMotionError, null> => {
    if (!(lead > 0))
      return refuseHumanMotion({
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
        return refuseHumanMotion({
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
      return refuseHumanMotion({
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
      return admitHumanNumericRange(path, speed, {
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
        return refuseHumanMotion({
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
  return withContactWarnings(solved, read);
}
