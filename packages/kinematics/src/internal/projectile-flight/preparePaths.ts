import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { playedMeeting } from "../human-intercept/playedMeeting";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IFloor } from "./IFloor";
import type { IPreparedFlights } from "./IPreparedFlights";
import type { ITrajectory } from "./ITrajectory";
import { retainedPropsOf } from "../performance/retainedProps";
import { carriedMotion } from "./carriedMotion";
import { collectFixedPropObstacles } from "./collectFixedPropObstacles";
import { firstPropHit } from "./firstPropHit";
import { flightBody } from "./flightBody";
import { prepareRebound } from "./prepareRebound";
import { prepareLaunch } from "./prepareLaunch";
import { prepareTrajectory } from "./prepareTrajectory";
import { preparedFloor } from "./preparedFloor";
import { throwerOf } from "./throwerOf";

/** Prepare once against the complete kinematic clock, before any playback cut. */
export function preparePaths(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request: Pick<IAutoMovieCompilerRequest, "model" | "environment"> | undefined,
  releases: ReadonlyMap<string, Parameters<typeof prepareLaunch>[0]>,
  relays: readonly Parameters<typeof prepareLaunch>[0][] = [],
): IAutoMovieResult<IPreparedFlights, IAutoMovieCompilerFinding, null> {
  interface IPath {
    readonly prop: string;
    readonly time: number;
    readonly caught?: number;
    readonly trajectory: ITrajectory;
  }
  const { timing } = snapshot;
  const bodies = retainedPropsOf(reader)?.bodies;
  const flies: boolean = releases.size > 0 || relays.length > 0;
  if (flies && snapshot.environment && !request)
    return motionFailure("motion.flight", "service", snapshot.environment.id, "the environment collision reader",
      "A placed release requires its environment's measured geometry.");
  const floor: IFloor | undefined = !snapshot.releaseOnly && flies && request ? preparedFloor(snapshot, request.environment) : undefined;
  const fixedObstacles = !snapshot.releaseOnly && flies && request
    ? collectFixedPropObstacles(snapshot, request.model) : [];
  const launches: IPreparedFlights["launches"][number][] = [];
  const interactions: Reader.IInteraction[] = [];
  const paths: IPath[] = [];
  const meetings = new Map<NonNullable<IHumanAction["intercept"]>, number>();
  const receipts = new Map<string, { launch: typeof launches[number]["launch"]; end: number; dragSpeedBound?: number }>();
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const release of relays.length ? [...releases.values(), ...relays] : releases.values()) {
    const { prop, row, time } = release;
    const { performer, action, occurrence } = row;
    const retained = bodies?.get(prop);
    const body: ReturnType<typeof flightBody> = retained ? { success: true, value: retained }
      : flightBody(snapshot, prop, request);
    if (!body.success) {
      errors.push(...body.errors);
      continue;
    }
    const returned = release.props.aim.type === "rebound" ? prepareRebound(release, reader, releases, body.value, floor) : undefined;
    if (returned && !returned.success) return returned;
    const landing = returned?.value;
    const held = release.props.aim.type === "inherit" ? carriedMotion(release, reader, body.value) : undefined;
    if (held && !held.success) {
      for (const error of held.errors)
        errors.push({ ...error, segments: [...occurrence.path, "aim", ...error.segments] });
      continue;
    }
    const carried = held?.value;
    const velocity = landing?.velocity ?? carried?.velocity;
    // A sphere keeps its displayed rotation, and its spin enters at contact.
    const rate = carried && !body.value.sphere ? V.length(carried.angular) : 0;
    const launch: ReturnType<typeof prepareLaunch> = prepareLaunch(velocity ? { ...release, props: {
      aim: { type: "velocity", velocity },
      attitude: release.props.attitude ?? (carried && rate > 0 ? { kind: "spin", rate: rate * Rotation.RAD2DEG,
        axis: Q.rotateVector(Q.inverse(release.frame.rotation), carried.angular) } : undefined),
    } } : release, reader, releases, body.value, throwerOf(snapshot, row));
    if (!launch.success) {
      errors.push(...launch.errors);
      continue;
    }
    if (landing) launch.value.rebound = landing.rebound;
    const index: typeof timing.calls[number] | undefined = timing.calls.find((call) => timing.performers[call.index] === performer && call.action === action);
    const event: Reader.IInteraction = {
      id: JSON.stringify(["release", performer, prop, time]), kind: "release", source: "scriptedCue",
      filmSecond: time, actor: performer, object: prop, target: null, actionIndex: index?.ordinal ?? null,
      occurrence, reaction: null, point: launch.value.point, velocity: launch.value.velocity,
      normal: null, impulse: null, force: null, exit: null,
      ...(body.value.body && { mass: body.value.body.mass }),
    };
    if (snapshot.releaseOnly) {
      interactions.push(event);
      receipts.set(event.id, { launch: launch.value, end: time });
      continue;
    }
    let caught: number | undefined = landing?.caught ?? release.caught;
    for (const { intercept, row: receiving } of timing.humans ?? []) {
      if (!intercept) continue;
      const { against, prop: object } = intercept.part.props;
      if (object !== prop || against.performer !== performer || against.action !== action) continue;
      if (caught !== undefined)
        return motionFailure("motion.intercept", "conflict", prop, "a single receiver per release",
          "More than one receiver claims this flight.");
      const { clock } = intercept;
      // A numeric delay fixes the time of the meeting, whatever the launch. Its place
      // is not compared with the placed one: `prepareIntercept` reads this very flight
      // at that time and leads the hands there, and refuses a flight that has ended or
      // passed them. A place out of reach is a hold that the body solve refuses.
      const meeting: number | null = intercept.release ? playedMeeting(intercept.release, event, launch.value, intercept) : clock.caught;
      if (meeting === null)
        return motionFailure("motion.intercept", "timing", prop, "a release that still leads to a meeting within the catch",
          "What follows the throw changes its launch, so the prop does not meet the hands between the approach and the end of the give.");
      // Whoever waits for this instant would keep the time of the earlier launch.
      // The catch itself holds no other part that could: its request admits none.
      const bound = meeting === clock.caught ? undefined : timing.waits?.find((wait) =>
        wait.performer === intercept.performer && wait.action === intercept.action && (wait.name === null
          ? receiving.decisive === clock.caught
          : receiving.instants.some((mark) => mark.name === wait.name && mark.filmSecond === clock.caught)));
      if (bound)
        return motionFailure("motion.intercept", "conflict", bound.waiter, "a time taken from the release or from the end of the catch",
          "What follows the throw moves the meeting, and this takes its time from it.");
      if (!intercept.release) {
        const { after } = intercept.part.props;
        if (typeof after !== "number" || !(after > 0) || time + after !== intercept.clock.caught)
          return motionFailure("motion.intercept", "timing", prop, "the named release plus the meeting delay",
            "The placed catch disagrees with the launch time.", ["after"]);
      }
      if (body.value.body?.drag && typeof intercept.part.props.after !== "number")
        return motionFailure("motion.intercept", "service", prop, "a timed reception under drag",
          "The crossing clock assumes constant horizontal velocity.", ["after"]);
      caught = meeting;
      meetings.set(intercept, meeting);
    }
    // Stop at an authored strike as well. The incoming left limit
    // supplies the measured ball frame for the next launch.
    // Of several strikes the first ends this flight, and the next one starts from there.
    let struck: number | undefined;
    for (const action of timing.humans ?? []) for (const part of action.parts) {
      if (part.type !== "custodyStrike" || part.props.prop !== prop) continue;
      const hit = action.row.instants.find((mark) => mark.name === part.props.time)?.filmSecond;
      if (hit === undefined || hit <= time || hit > action.row.interval.end || hit >= timing.interval.end) continue;
      struck = Math.min(struck ?? hit, hit);
    }
    if (struck !== undefined && caught !== undefined && struck <= caught)
      return motionFailure("motion.flight", "conflict", prop, "one terminal contact per flight",
        "A strike competes with another claim on the incoming ball.");
    caught ??= struck;
    // The left limit at catch is the last incoming sample. Searching the
    // uncut leg could invent a later landing on an already captured ball.
    const end = caught ?? timing.interval.end;
    const trajectory = prepareTrajectory(launch.value, body.value, event, end, floor, carried);
    if (!trajectory.success) {
      errors.push(...trajectory.errors);
      continue;
    }
    let resolvedTrajectory: ITrajectory = trajectory.value;
    if (body.value.sphere && fixedObstacles.length) {
      const hitLimit = trajectory.value.interactions[1]?.filmSecond ?? end;
      const propHit = firstPropHit(fixedObstacles, prop, body.value.sphere, trajectory.value, time, hitLimit);
      if (propHit) {
        const hitEvent: Reader.IInteraction = {
          ...event,
          id: `hit:${prop}:${propHit.target}:${propHit.time}`,
          kind: "hit",
          source: "collisionSolver",
          filmSecond: propHit.time,
          target: propHit.target,
          velocity: propHit.state.velocity,
          point: propHit.point,
          normal: propHit.normal,
          exit: { x: 0, y: 0, z: 0 },
          outcome: "stick",
        };
        const stopPosition = { ...propHit.state.position };
        const stopRotation = propHit.state.rotation ? { ...propHit.state.rotation } : undefined;
        const baseRead = trajectory.value.read;
        resolvedTrajectory = {
          interactions: [event, hitEvent],
          dragSpeedBound: trajectory.value.dragSpeedBound,
          read(instant) {
            if (instant.filmSecond > propHit.time || (instant.filmSecond === propHit.time && instant.side !== "left"))
              return {
                position: { ...stopPosition },
                velocity: { x: 0, y: 0, z: 0 },
                ...(stopRotation ? { rotation: { ...stopRotation } } : {}),
              };
            return baseRead(instant);
          },
        };
      }
    }
    if (landing && (resolvedTrajectory.interactions.length !== 2 ||
        !(V.distance(resolvedTrajectory.read({ filmSecond: landing.caught, side: "left" }).position,
          landing.position) <= Film.FILM_SITE)))
      return motionFailure("motion.flight", "reach", prop, "one bounce returning to the registered grip",
        "The integrated flight does not meet its returning hand.");
    paths.push({ prop, time, caught, trajectory: resolvedTrajectory });
    const flight = structuredClone(launch.value);
    launches.push({ performer, action, launch: flight });
    receipts.set(event.id, { launch: flight, end: resolvedTrajectory.interactions[1]?.filmSecond ?? end,
      dragSpeedBound: resolvedTrajectory.dragSpeedBound });
    // ECMAScript array length must be strictly below 2^32. Avoid passing
    // event counts as function argument counts when a take is long.
    if (interactions.length + resolvedTrajectory.interactions.length >= 0x1_0000_0000)
      return motionFailure("motion.flight", "range", prop, "a representable interaction list",
        "The combined flight receipts exceed array capacity.");
    for (const item of structuredClone(resolvedTrajectory.interactions)) interactions.push(item);
  }
  if (errors.length) return { success: false, errors, value: null };
  return { success: true, value: {
    releases: receipts, launches, meetings, interactions: interactions.sort((a, b) => a.filmSecond - b.filmSecond),
    read(instant) {
      const flights: Reader.IFlight[] = [];
      for (const { prop, time, trajectory, caught } of paths)
        if ((time < instant.filmSecond || (time === instant.filmSecond && instant.side !== "left")) &&
            (caught === undefined || instant.filmSecond < caught ||
              (instant.filmSecond === caught && instant.side === "left")))
          flights.push({ prop, state: trajectory.read(instant) });
      return flights;
    },
  } };
}
