import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryRotationOperations as Rotation } from "@automovie/geometry";
import type { IAutoMovieMotionEntityPlan, IAutoMovieMotionTravelRate, IAutoMovieMotionTravelRoll } from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import { planTrajectory } from "../motion-path/timing/planTrajectory";
import { prepareOrbit } from "../orbit/prepareOrbit";
import { prepareOrbitAscent } from "../orbit/prepareOrbitAscent";
import { prepareStates } from "../orbit/prepareStates";
import type { IRoute } from "./IRoute";
import { channelValue } from "./channelValue";
import { prepareFlight } from "./prepareFlight";
import { prepareJet } from "./prepareJet";
import { prepareLever } from "./prepareLever";
import { prepareMove } from "./prepareMove";
import { prepareRateChannel } from "./prepareRateChannel";
import { prepareRoute } from "./prepareRoute";
import { prepareSail } from "./prepareSail";
import { prepareWings } from "./prepareWings";

export function prepareEntityClock(
  source: Extract<IEntityClock["source"], { type: "entity" }>,
  trajectory?: IEntityClock.IInputs["trajectory"],
  overlap?: (index: number, start: number, available: number) => void,
  reportFlight?: Parameters<typeof prepareFlight>[1],
): IEntityClock | null {
  const { course } = source;
  const channels = new Map<string, { link: string; initial: number; moves: IEntityClock.IMove[] }>();
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  const times = new Map<string, number>();
  const rates: IAutoMovieMotionTravelRate[] = [];
  const rolls: IAutoMovieMotionTravelRoll[] = [];
  let first = Infinity;
  let last = -Infinity;
  let path: IEntityClock.IMove | undefined;
  let route: IRoute | undefined;
  function include(start: number, end: number): void {
    first = Math.min(first, start);
    last = Math.max(last, end);
  }
  function cue(name: string | undefined, time: number): boolean {
    if (name === undefined) return true;
    if (times.has(name) || !name || !Number.isFinite(time)) return false;
    times.set(name, time);
    instants.push({ name, time });
    return true;
  }
  function add(link: string, move: IEntityClock.IMove): boolean {
    const row = channels.get(link);
    const previous = row?.moves.at(-1);
    if (row && (!previous || previous.end > move.start || previous.to !== move.from)) return false;
    if (row) row.moves.push(move);
    else channels.set(link, { link, initial: move.from, moves: [move] });
    include(move.start, move.end);
    return true;
  }
  let flight: IEntityClock["flight"];
  let jet: IEntityClock["jet"];
  let orbit: IEntityClock["orbit"];
  let states: IEntityClock["states"];
  let banked: IEntityClock["banked"];
  let sail: IEntityClock["sail"];
  let wings: IEntityClock["wings"];
  if (course?.type === "sail" || course?.type === "planing") {
    if (source.start === undefined || source.end === undefined) return null;
    const plan = prepareSail(course, source.start, source.end);
    if (!plan || (plan.crossing !== undefined && !cue("boom crosses", plan.crossing))) return null;
    sail = plan;
    include(plan.start, plan.end);
  } else if (course?.type === "states" || course?.type === "ascent") {
    const plan = course.type === "states" ? prepareStates(course) : prepareOrbitAscent(course);
    if (!plan) return null;
    states = plan;
    include(plan.start, plan.end);
    for (const { label, time } of plan.instants) if (!cue(label, time)) return null;
  } else if (course?.type === "orbit") {
    const plan = prepareOrbit(course);
    if (!plan) return null;
    orbit = plan;
    include(plan.epoch, Infinity);
    for (const { name, time } of plan.instants) if (!cue(name, time)) return null;
  } else if (course?.type === "jet") {
    const plan = prepareJet(course);
    if (!plan) return null;
    jet = plan;
    include(plan.start, plan.end);
    for (let i = 0; i < plan.count; ++i) {
      const begin = plan.start + i * plan.period;
      const cutoff = begin + plan.law.power;
      const next = plan.start + (i + 1) * plan.period;
      const coast = course.contraction + course.refill === 1 ? next : cutoff + course.refill * plan.period;
      if (!(begin < cutoff && cutoff < coast && coast <= next) ||
          !cue("contract" + i, begin) || !cue("refill" + i, cutoff) || !cue("coast" + i, coast)) return null;
    }
  } else if (course?.type === "flight") {
    const plan = prepareFlight(course, reportFlight);
    if (!plan) return null;
    flight = plan;
    include(plan.start, plan.end);
    for (const { label, time } of plan.instants) if (!cue(label, time)) return null;
  } else if (course?.type === "trajectory") {
    const { bank } = course;
    if (bank !== undefined && !(bank >= 0 && Number.isFinite(bank))) return null;
    if (!trajectory && bank !== undefined && course.trajectory.kind === "timed") {
      const result = planTrajectory(course.trajectory);
      if (!result.success) return null;
      trajectory = result.value;
      banked = trajectory;
    }
    if (trajectory) {
      if (bank !== undefined && trajectory.bends.some(({ speed, radius }) =>
        Math.atan(speed ** 2 / radius / Gravity.STANDARD) * Rotation.RAD2DEG > bank)) return null;
      include(trajectory.knots[0]!, trajectory.end);
      for (const { label, time } of trajectory.instants) if (!cue(label, time)) return null;
    } else {
      const prepared = prepareRoute(course.trajectory);
      if (!prepared) return null;
      if (bank !== undefined && prepared.legs.some(({ profile, curvature }) => profile.type === "profile" &&
          Math.atan(profile.peak ** 2 * Math.abs(curvature) / Gravity.STANDARD) * Rotation.RAD2DEG > bank)) return null;
      route = prepared;
      if (!cue("depart", route.start) || !cue("stop", route.end)) return null;
      include(route.start, route.end);
    }
  } else if (course?.type === "path") {
    const { run } = course;
    if ("from" in run) {
      const trip = prepareMove({ type: "jerk-limited", ...run }, 0);
      if (!trip) return null;
      path = trip;
      if (!cue("depart", trip.start) || !cue("arrive", trip.end)) return null;
      include(path.start, path.end);
    } else {
      if (!run.length || run.some((mark, i) => !Number.isFinite(mark.distance) ||
          !Number.isFinite(mark.time) || (i > 0 && (mark.time <= run[i - 1]!.time ||
            !Number.isFinite(mark.time - run[i - 1]!.time))))) return null;
      include(run[0]!.time, run[run.length - 1]!.time);
      if (!cue("depart", first) || !cue("arrive", last)) return null;
    }
  } else if (course && course.type !== "translation" && (course.type !== "placement" || course.carrier)) return null;
  if (source.loads?.length) return null;
  for (const [index, travel] of (source.travels ?? []).entries()) {
    switch (travel.type) {
      case "rate":
        rates.push(travel);
        for (const { at } of travel.keys)
          if (at !== "start" && "time" in at) include(at.time, at.time);
        break;
      case "roll":
        rolls.push(travel);
        break;
      case "held":
        if (channels.has(travel.link) || !Number.isFinite(travel.value)) return null;
        channels.set(travel.link, { link: travel.link, initial: travel.value, moves: [] });
        break;
      case "track": {
        const offset = typeof travel.after === "string" ? times.get(travel.after) : travel.after ?? 0;
        if (offset === undefined || travel.release !== undefined || travel.launch !== undefined) return null;
        const move = prepareMove(travel.profile, offset);
        const prior = channels.get(travel.link)?.moves.at(-1);
        if (move && prior && prior.end > move.start) {
          overlap?.(index, move.start, prior.end);
          return null;
        }
        if (!move || !add(travel.link, move) || !cue(travel.begin, move.start) || !cue(travel.finish, move.end))
          return null;
        break;
      }
      case "indexed": {
        const { values, followers = [], link } = travel.stops;
        const { duration, trips, rate, acceleration, jerk } = travel;
        let at = travel.initial;
        const exists = (id: number): boolean => Number.isSafeInteger(id) && id >= 0 && id < values.length;
        const owned = [link, ...followers.map((f) => f.link)];
        if (!exists(at) || !values.every(Number.isFinite) || !trips.length ||
            ![duration, rate, acceleration, jerk].every((n) => Number.isFinite(n) && n > 0) ||
            new Set(owned).size !== owned.length || owned.some((key) => channels.has(key)) ||
            followers.some((f) => (f.stop !== undefined && !exists(f.stop)) ||
              ![f.rest, f.engaged].every(Number.isFinite))) return null;
        let ready = -Infinity;
        for (const trip of trips) {
          if (!exists(trip.to) || !Number.isFinite(trip.start) || trip.start < ready) return null;
          const depart = trip.start + duration;
          const move = prepareMove({ type: "jerk-limited", from: values[at]!, to: values[trip.to]!,
            start: depart, rate, acceleration, jerk }, 0);
          if (!move || !(depart > trip.start) || !add(link, move)) return null;
          const finish = move.end + duration;
          if (!(finish > move.end) || !cue(trip.begin, trip.start) || !cue(trip.depart, depart) ||
              !cue(trip.arrive, move.end) || !cue(trip.finish, finish)) return null;
          for (const follower of followers) {
            const { rest, engaged, stop } = follower;
            const was = ready !== -Infinity && (stop === undefined || stop === at);
            const next = stop === undefined || stop === trip.to;
            if (!add(follower.link, { from: was ? engaged : rest, to: rest, shape: { type: "minimum-jerk" },
              start: trip.start, end: depart }) ||
              !add(follower.link, { from: rest, to: next ? engaged : rest, shape: { type: "minimum-jerk" },
                start: move.end, end: finish })) return null;
          }
          include(trip.start, finish);
          at = trip.to;
          ready = finish;
        }
        break;
      }
      case "lever": {
        const move = prepareLever(travel, source.end);
        if (!move || !add(travel.link, move) || !cue("release", travel.start) || !cue("launch", move.end))
          return null;
        break;
      }
      case "recoil": {
        const { travel: distance, mass, shot, link, start } = travel;
        // Equal and opposite launch momentum. Constant braking makes the
        // average speed half the initial speed until the carriage stops.
        const duration: number = 2 * distance / (shot.speed * (shot.mass / mass));
        const end: number = start + duration;
        if (![distance, mass, shot.speed, shot.mass].every((x) => Number.isFinite(x) && x > 0) ||
            !(end > start) || !cue("fire", start) || !cue("recoilEnd", end) ||
            !add(link, { start, end, from: 0, to: distance, shape: { type: "braked" } })) return null;
        break;
      }
      case "wings": {
        const plan = prepareWings(travel);
        if (!plan || wings) return null;
        wings = plan;
        break;
      }
      case "band":
      case "chainWave":
      case "planted":
      case "rotors":
      case "stride":
      case "sway":
      case "swing":
      case "trail":
      case "wave": return null;
    }
  }
  const start = source.start ?? (first === Infinity ? 0 : first);
  const end = source.end ?? (last === -Infinity ? start : last);
  if (!Number.isFinite(start) || !(end >= start) || (source.travels?.length && !source.model &&
      (!wings || wings.wings.shoulders || source.travels.length !== 1))) return null;
  const ordered: IEntityClock.IChannel[] = [...channels.values()];
  const driven = new Set(channels.keys());
  for (const drive of rates) {
    if (driven.has(drive.link)) return null;
    const row = prepareRateChannel(drive, start, end, flight?.legs);
    if (!row) return null;
    driven.add(drive.link);
    ordered.push(row);
  }
  // Jolt 7f019b73 WheeledVehicleController.cpp:704-713, no slip.
  // Read the actual slide coordinate at engagement, including mid-ramp.
  for (const drive of rolls) {
    const along = channels.get(drive.along);
    const at: number | undefined = typeof drive.start === "string" ? times.get(drive.start) : drive.start ?? start;
    const scale: number = 2 * Rotation.RAD2DEG / drive.diameter;
    if (!along || !drive.links.length || at === undefined || !(at >= start && at <= end) ||
        !(scale > 0 && Number.isFinite(scale))) return null;
    const roll = { along: drive.along, start: at, scale, initial: channelValue(along, at) };
    for (const link of drive.links) {
      if (driven.has(link)) return null;
      driven.add(link);
      ordered.push({ link, initial: 0, moves: [], roll });
    }
  }
  return { start, end, source, channels: ordered, path, route, flight, jet, orbit, states, banked, sail, wings,
    instants: instants.filter((item) => item.time >= start && item.time <= end).sort((a, b) => a.time - b.time) };
}
