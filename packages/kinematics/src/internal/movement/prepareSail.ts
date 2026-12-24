import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionCoursePlaning,
  IAutoMovieMotionCourseSail,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePlaning } from "./preparePlaning";

/** Prepare the heading clock and bound the worst heel before integrating the turn. */
export function prepareSail(
  course: IAutoMovieMotionCourseSail | IAutoMovieMotionCoursePlaning,
  start: number,
  end: number,
): prepareSail.IPlan | null {
  if (!(end > start &&
    Number.isFinite(start) &&
    Number.isFinite(end)))
    return null;
  const { placement } = course;
  if (course.type === "planing") {
    const plane = preparePlaning(course);
    if (!plane) return null;
    const state = {
      heading: 0,
      speed: course.speed,
      heel: 0,
      leeway: 0,
      boom: 0,
    };
    return { start, end, placement, first: state, last: state, ...plane };
  }
  const { hull, sails, wind, density = 1000, heading, turn, boom } = course;
  if (!sails.length || !(density > 0 && Number.isFinite(density) &&
      hull.vanishing >= 0 && hull.vanishing <= 180) ||
      ![heading, wind.x, wind.y, wind.z].every(Number.isFinite) ||
      !Object.entries(hull).every(([k, v]) => k === "vanishing" || (v > 0 && Number.isFinite(v)))) return null;
  const first = steady(course, heading);
  if (!first) return null;
  const base = { start, end, placement, first, boom, trim: 0, rise: 0 };
  if (!turn) return { ...base, last: first };
  const { acceleration, rate } = turn;
  if (!(turn.start >= start &&
    acceleration > 0 &&
    rate > 0 &&
    Number.isFinite(acceleration + rate)) ||
      !(wind.x || wind.z)) return null;
  const last = steady(course, turn.heading);
  if (!last) return null;
  const travel = wrap(turn.heading - heading);
  const distance = Math.abs(travel);
  const downwind = Math.atan2(wind.x, wind.z) / Q.DEG2RAD;
  const stern = wrap(downwind - heading) / travel;
  const bow = wrap(downwind + 180 - heading) / travel;
  const fraction = stern > 0 && stern < 1 ? stern : bow;
  if (!(fraction > 0 && fraction < 1)) return null;
  const peak = Math.min(rate, Math.sqrt(acceleration * distance));
  const ramp = peak / acceleration;
  const finish = turn.start + distance / peak + ramp;
  const heel = Math.atan(Math.max(first.speed, last.speed) * peak * Q.DEG2RAD * hull.depth /
    (Gravity.STANDARD * hull.metacentre)) / Q.DEG2RAD;
  if (!(finish <= end && finish > turn.start &&
      heel + Math.max(Math.abs(first.heel), Math.abs(last.heel)) <= hull.vanishing)) return null;
  const delta = distance * fraction;
  const crossing = delta < peak * ramp / 2
    ? turn.start + Math.sqrt(2 * delta / acceleration)
    : distance - delta < peak * ramp / 2
      ? finish - Math.sqrt(2 * (distance - delta) / acceleration)
      : turn.start + delta / peak + ramp / 2;
  if (!(turn.start < crossing && crossing < finish)) return null;
  return {
    ...base,
    last,
    crossing,
    turn: { start: turn.start, finish, peak, ramp, travel, fraction },
  };
}

export namespace prepareSail {
  export interface IState {
    heading: number;
    speed: number;
    heel: number;
    boom: number;
    leeway: number;
  }
  export interface IPlan {
    start: number;
    end: number;
    placement?: IAutoMovieRigidTransform;
    first: IState;
    last: IState;
    boom?: string;
    rise: number;
    trim: number;
    crossing?: number;
    turn?: { start: number; finish: number; peak: number; ramp: number; travel: number; fraction: number };
  }
}

function wrap(angle: number): number {
  return angle - 360 * Math.floor((angle + 180) / 360);
}

/** Core sailSteady (1c4241bff8) balances apparent wind pressure against
 * wetted drag and keel reaction, then takes moments about the keel. */
function steady(
  course: IAutoMovieMotionCourseSail,
  heading: number,
): prepareSail.IState | null {
  const { hull, wind, sails, density = 1000 } = course;
  const yaw = heading * Q.DEG2RAD;
  const forward = Math.sin(yaw) * wind.x + Math.cos(yaw) * wind.z;
  const across = Math.cos(yaw) * wind.x - Math.sin(yaw) * wind.z;
  const angle = forward === 0 && across === 0
    ? 0
    : Math.atan2(Math.abs(across), -forward);
  let area = 0, moment = 0;
  for (const sail of sails) {
    const luff = sail.luff ?? 25;
    if (!(sail.area > 0 && sail.height > 0 && luff >= 0 && luff <= 180 &&
        Number.isFinite(sail.area + sail.height))) return null;
    if (angle >= luff * Q.DEG2RAD) {
      area += sail.area;
      moment += sail.area * (sail.height + hull.depth);
    }
  }
  if (!area && (forward || across)) return null;
  const side = across < 0 ? -1 : 1;
  const ahead = Math.sin(angle / 2), lateral = side * Math.cos(angle / 2);
  const drive = Math.sqrt(
    1.225 * area * ahead / (density * 0.008 * hull.wetted),
  );
  const slip = side *
    Math.sqrt(1.225 * area * Math.abs(lateral) / (density * hull.keel));
  const normal = Math.max(0, forward * ahead + across * lateral) /
    (1 +
    drive * ahead +
    slip * lateral);
  const speed = drive * normal;
  const heel = Math.atan2(-0.5 * 1.225 * normal ** 2 * lateral * moment,
    hull.mass * Gravity.STANDARD * hull.metacentre) / Q.DEG2RAD;
  if (!(Math.abs(heel) <= hull.vanishing &&
    Number.isFinite(speed)))
    return null;
  return {
    heading,
    speed,
    heel,
    boom: side * angle / (2 * Q.DEG2RAD),
    leeway: speed === 0 ? 0 : Math.atan2(slip * normal, speed),
  };
}
