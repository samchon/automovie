import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTravelRate,
  IAutoMovieMotionTravelRoll,
} from "@automovie/interface";

import { planTrajectory } from "../motion-path/timing/planTrajectory";
import { prepareOrbit } from "../orbit/prepareOrbit";
import { prepareOrbitAscent } from "../orbit/prepareOrbitAscent";
import { prepareStates } from "../orbit/prepareStates";
import type { IEntityClock } from "./IEntityClock";
import type { IPeriodicCycle } from "./IPeriodicCycle";
import type { IRoute } from "./IRoute";
import { channelValue } from "./channelValue";
import { prepareFlight } from "./prepareFlight";
import { prepareHop } from "./prepareHop";
import { prepareJet } from "./prepareJet";
import { prepareLever } from "./prepareLever";
import { prepareMove } from "./prepareMove";
import { preparePairCycle } from "./preparePairCycle";
import { preparePeriodicCycle } from "./preparePeriodicCycle";
import { prepareRateChannel } from "./prepareRateChannel";
import { prepareRotorLift } from "./prepareRotorLift";
import { prepareRoute } from "./prepareRoute";
import { prepareSail } from "./prepareSail";
import { prepareWings } from "./prepareWings";
import { sampleMove } from "./sampleMove";

export function prepareEntityClock(
  source: Extract<IEntityClock["source"], { type: "entity" }>,
  trajectory?: IEntityClock.IInputs["trajectory"],
  overlap?: (index: number, start: number, available: number) => void,
  reportFlight?: Parameters<typeof prepareFlight>[1],
): IEntityClock | null {
  const { course } = source;
  const rotors = source.travels?.find((drive) => drive.type === "rotors");
  if (rotors && course?.type !== "states") return null;
  const cycles: IPeriodicCycle[] = [];
  function register(cycle: IPeriodicCycle | null): boolean {
    if (!cycle || cycles.some((c) => c.name === cycle.name)) return false;
    cycles.push(cycle);
    return true;
  }
  const channels = new Map<string, { link: string; initial: number; moves: IEntityClock.IMove[] }>();
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  const times = new Map<string, number>();
  const rates: IAutoMovieMotionTravelRate[] = [];
  const rolls: IAutoMovieMotionTravelRoll[] = [];
  let first = Infinity;
  let last = -Infinity;
  let path: IEntityClock.IMove | undefined;
  let trail: IEntityClock["trail"];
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
    if (
      row &&
      (!previous ||
      previous.end > move.start ||
      previous.to !== move.from)
    )
      return false;
    if (row) row.moves.push(move);
    else channels.set(link, { link, initial: move.from, moves: [move] });
    include(move.start, move.end);
    return true;
  }
  let flight: IEntityClock["flight"];
  let tip: string | undefined;
  let jet: IEntityClock["jet"];
  let orbit: IEntityClock["orbit"];
  let ascent: IEntityClock["ascent"];
  let sail: IEntityClock["sail"];
  let wings: IEntityClock["wings"];
  if (course?.type === "sail" || course?.type === "planing") {
    if (source.start === undefined || source.end === undefined) return null;
    const plan = prepareSail(course, source.start, source.end);
    if (
      !plan ||
      (plan.crossing !== undefined &&
      !cue("boom crosses", plan.crossing))
    )
      return null;
    sail = plan;
    include(plan.start, plan.end);
  } else if (course?.type === "states" || course?.type === "ascent") {
    const lift = course.type === "states" && rotors
      ? prepareRotorLift(course, rotors)
      : undefined;
    if (lift === null) return null;
    if (lift) rates.push(...lift.rates);
    if (course.type === "ascent") {
      const climb = prepareOrbitAscent(course);
      if (!climb) return null;
      ascent = climb;
    }
    const plan = lift ??
      ascent ??
      (course.type === "states" ? prepareStates(course) : null);
    if (!plan) return null;
    include(plan.start, plan.end);
    for (const { label, time } of plan.instants)
      if (!cue(label, time)) return null;
  } else if (course?.type === "orbit") {
    const plan = prepareOrbit(course);
    if (!plan) return null;
    orbit = plan;
    include(plan.epoch, Infinity);
    for (const { name, time } of plan.instants)
      if (!cue(name, time)) return null;
  } else if (course?.type === "hop") {
    const plan = prepareHop(course);
    if (!plan || !cue("touchdown1", plan.start)) return null;
    for (let i = 0; i < course.count; ++i) {
      const launch = plan.takeoff(i);
      const top = launch + plan.rise;
      const next = plan.touchdown(i + 1);
      if (!(plan.touchdown(i) < launch && launch < top && top < next) ||
          !cue("takeoff" + (i + 1), launch) || !cue("apex" + (i + 1), top) ||
          !cue("touchdown" + (i + 2), next)) return null;
    }
    include(plan.start, plan.end);
  } else if (course?.type === "jet") {
    const plan = prepareJet(course);
    if (!plan) return null;
    jet = plan;
    include(plan.start, plan.end);
    for (let i = 0; i < plan.count; ++i) {
      const begin = plan.start + i * plan.period;
      const cutoff = begin + plan.law.power;
      const next = plan.start + (i + 1) * plan.period;
      const coast = course.contraction + course.refill === 1
        ? next
        : cutoff + course.refill * plan.period;
      if (!(begin < cutoff && cutoff < coast && coast <= next) ||
          !cue("contract" + i, begin) || !cue("refill" + i, cutoff) || !cue("coast" + i, coast)) return null;
    }
  } else if (course?.type === "flight") {
    const plan = prepareFlight(course, reportFlight);
    if (!plan) return null;
    flight = plan;
    include(plan.start, plan.end);
    for (const { label, time } of plan.instants)
      if (!cue(label, time)) return null;
  } else if (course?.type === "trajectory") {
    const { bank } = course;
    if (bank !== undefined && !(bank >= 0 &&
      Number.isFinite(bank)))
      return null;
    if (!trajectory && bank !== undefined && course.trajectory.kind === "timed") {
      const result = planTrajectory(course.trajectory);
      if (!result.success) return null;
      trajectory = result.value;
    }
    if (trajectory) {
      if (bank !== undefined && trajectory.bends.some(({ speed, radius }) =>
        Math.atan(speed ** 2 / radius / Gravity.STANDARD) * Rotation.RAD2DEG > bank)) return null;
      include(trajectory.knots[0]!, trajectory.end);
      for (const { label, time } of trajectory.instants)
        if (!cue(label, time)) return null;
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
  } else if (course?.type === "translation") {
    include(0, Infinity);
  } else if (course && (course.type !== "placement" ||
    course.carrier))
    return null;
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
        if (channels.has(travel.link) || !Number.isFinite(travel.value))
          return null;
        channels.set(travel.link, {
          link: travel.link,
          initial: travel.value,
          moves: [],
        });
        break;
      case "track": {
        const offset = typeof travel.after === "string"
          ? times.get(travel.after)
          : (travel.after ?? 0);
        if (offset === undefined || travel.launch !== undefined) return null;
        const drive = prepareMove(travel.profile, offset);
        if (!drive) return null;
        let move: IEntityClock.IMove = drive;
        const release: number | undefined = travel.release;
        if (release !== undefined) {
          if (
            !(release >= drive.start &&
            release <= drive.end &&
            Number.isFinite(release))
          )
            return null;
          const { value, rate } = sampleMove(drive, release);
          if (!Number.isFinite(value) || !Number.isFinite(rate)) return null;
          move = { start: drive.start, end: Infinity, from: drive.from, to: value,
            shape: { type: "released", drive, release, value, rate } };
        }
        const prior = channels.get(travel.link)?.moves.at(-1);
        if (move && prior && prior.end > move.start) {
          overlap?.(index, move.start, prior.end);
          return null;
        }
        if (
          !add(travel.link, move) ||
          !cue(travel.begin, move.start) ||
          !cue(travel.finish, release ?? move.end)
        )
          return null;
        break;
      }
      case "indexed": {
        const { values, followers = [], link } = travel.stops;
        const { duration, trips, rate, acceleration, jerk } = travel;
        let at = travel.initial;
        const exists = (id: number): boolean => Number.isSafeInteger(id) &&
          id >= 0 &&
          id < values.length;
        const owned = [link, ...followers.map((f) => f.link)];
        if (!exists(at) || !values.every(Number.isFinite) || !trips.length ||
            ![duration, rate, acceleration, jerk].every((n) => Number.isFinite(n) && n > 0) ||
            new Set(owned).size !== owned.length || owned.some((key) => channels.has(key)) ||
            followers.some((f) => (f.stop !== undefined && !exists(f.stop)) ||
              ![f.rest, f.engaged].every(Number.isFinite))) return null;
        let ready = -Infinity;
        for (const trip of trips) {
          if (
            !exists(trip.to) ||
            !Number.isFinite(trip.start) ||
            trip.start < ready
          )
            return null;
          const depart = trip.start + duration;
          const move = prepareMove(
            {
              type: "jerk-limited",
              from: values[at]!,
              to: values[trip.to]!,
              start: depart,
              rate,
              acceleration,
              jerk,
            },
            0,
          );
          if (!move || !(depart > trip.start) || !add(link, move)) return null;
          const finish = move.end + duration;
          if (!(finish >
            move.end) || !cue(trip.begin, trip.start) || !cue(trip.depart, depart) ||
              !cue(trip.arrive, move.end) || !cue(trip.finish, finish)) return null;
          for (const follower of followers) {
            const { rest, engaged, stop } = follower;
            const was = ready !== -Infinity &&
              (stop === undefined ||
              stop === at);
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
        if (
          !move ||
          !add(travel.link, move) ||
          !cue("release", travel.start) ||
          !cue("launch", move.end)
        )
          return null;
        break;
      }
      case "recoil": {
        const { travel: distance, mass, shot, link, start } = travel;
        // Equal and opposite launch momentum. Constant braking makes the
        // average speed half the initial speed until the carriage stops.
        const duration: number = 2 * distance /
          (shot.speed *
          (shot.mass /
          mass));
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
      case "stride": {
        if (!register(preparePairCycle(travel))) return null;
        include(travel.start, travel.end ?? Infinity);
        break;
      }
      case "band": {
        // AutoMovie 3c0be7ab40 prepareBandTravel. The prismatic coordinate
        // accumulates metres, while one tread pitch completes one turn.
        const { link, path, pitch, speed, incline, epoch, direction, rails = [], ratings } = travel;
        const rating = ratings?.find((r) => r.incline >= incline);
        if (!(pitch > 0 && speed > 0 && incline >= 0 && Number.isFinite(incline) &&
            (!ratings ||
              (rating &&
              speed <= rating.speed))) || path.length < 3 ||
            path.some((p, i) => {
              const q = path[(i + 1) % path.length]!;
              const length: number = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
              return !(length > 0 && Number.isFinite(length));
            }) || new Set(rails.map((rail) => rail.name)).size !== rails.length ||
            !register(preparePeriodicCycle("tread", epoch, Infinity, speed / pitch))) return null;
        const rate: number = direction * speed;
        if (!add(link, { start: epoch, end: Infinity, from: 0, to: 0,
          shape: { type: "rate", initial: rate, final: rate } })) return null;
        break;
      }
      case "swing": {
        // AutoMovie 3c0be7ab40 prepareSwingTravel.ts and AutoMovieMotionFixture.test.ts.
        // The small-angle model adds the authored amplitude at each pumped reversal.
        const { link, length, start: angle, epoch, halves, pumps, increment, limit } = travel;
        const half: number = Math.PI * Math.sqrt(length / Gravity.STANDARD);
        const end: number = epoch + halves * half;
        if (!(Number.isSafeInteger(halves) && halves >= 0 && halves < 0x1_0000_0000 &&
            Number.isSafeInteger(pumps) && pumps >= 0 && pumps <= halves && increment >= 0 &&
            Math.abs(angle) <= limit && Number.isFinite(limit + increment) && Number.isFinite(end)) ||
            !register(preparePeriodicCycle("swing", epoch, end, 1 / (2 * half)))) return null;
        let from: number = angle;
        if (!halves) {
          if (channels.has(link)) return null;
          channels.set(link, { link, initial: angle, moves: [] });
          include(epoch, epoch);
        }
        for (let i = 0; i < halves; ++i) {
          const start: number = epoch +
            i * half, finish: number = epoch +
            (i +
            1) * half;
          const amplitude: number = Math.min(
            limit,
            Math.abs(from) + (i < pumps ? increment : 0),
          );
          const to: number = from > 0 ? -amplitude : amplitude;
          if (!(finish > start) || !cue("turn" + (i + 1), finish) ||
              !add(link, { start, end: finish, from, to, shape: { type: "harmonic" } })) return null;
          from = to;
        }
        break;
      }
      case "planted":
        if (course?.type !== "hop" || tip !== undefined || !travel.link)
          return null;
        tip = travel.link;
        break;
      case "rotors":
        if (travel !== rotors) return null;
        break;
      case "trail": {
        if (course?.type !== "path" || trail || !travel.links.length)
          return null;
        const offsets = new Map<string, { from: number; to: number }>();
        let from = 0;
        for (const { id, length, gap = 0 } of travel.links) {
          const to = from + length;
          if (
            !id ||
            offsets.has(id) ||
            !(to > from &&
            gap >= 0 &&
            Number.isFinite(to + gap))
          )
            return null;
          offsets.set(id, { from, to });
          from = to + gap;
        }
        trail = offsets;
        break;
      }
      case "chainWave":
      case "sway":
      case "wave":
        return null;
    }
  }
  if (wings?.frequency && last === -Infinity)
    include(source.start ?? 0, Infinity);
  const start = source.start ?? (first === Infinity ? 0 : first);
  const end = source.end ?? (last === -Infinity ? start : last);
  if (!Number.isFinite(start) || !(end >=
    start) || (source.travels?.length && !source.model &&
      source.travels.some((travel) => travel.type !== "stride" && travel.type !== "trail" &&
        (travel.type !== "wings" || travel.shoulders)))) return null;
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
    const at: number | undefined = typeof drive.start === "string"
      ? times.get(drive.start)
      : (drive.start ?? start);
    const scale: number = 2 * Rotation.RAD2DEG / drive.diameter;
    if (!along || !drive.links.length || at === undefined || !(at >= start &&
      at <= end) ||
        !(scale > 0 && Number.isFinite(scale))) return null;
    const roll = {
      along: drive.along,
      start: at,
      scale,
      initial: channelValue(along, at),
    };
    for (const link of drive.links) {
      if (driven.has(link)) return null;
      driven.add(link);
      ordered.push({ link, initial: 0, moves: [], roll });
    }
  }
  return {
    start,
    end,
    source,
    channels: ordered,
    cycles,
    path,
    trail,
    route,
    flight,
    tip,
    jet,
    orbit,
    ascent,
    sail,
    wings,
    instants: instants.filter((item) => item.time >= start && item.time <= end).sort(
      (a, b) => a.time - b.time,
    ),
  };
}
