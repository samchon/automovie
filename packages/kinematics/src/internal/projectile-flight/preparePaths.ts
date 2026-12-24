import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { retainedPropsOf } from "../performance/retainedProps";
import { sameRelease } from "../performance/sameRelease";
import type { IFloor } from "./IFloor";
import type { IPreparedFlights } from "./IPreparedFlights";
import type { ITrajectory } from "./ITrajectory";
import { carriedMotion } from "./carriedMotion";
import { collectFixedPropObstacles } from "./collectFixedPropObstacles";
import { firstPropHit } from "./firstPropHit";
import { flightBody } from "./flightBody";
import { prepareLaunch } from "./prepareLaunch";
import { prepareRebound } from "./prepareRebound";
import { prepareTrajectory } from "./prepareTrajectory";
import { preparedFloor } from "./preparedFloor";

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
  const floor: IFloor | undefined = !snapshot.releaseOnly && flies && request
    ? preparedFloor(snapshot, request.environment)
    : undefined;
  const fixedObstacles = !snapshot.releaseOnly && flies && request
    ? collectFixedPropObstacles(snapshot, request.model)
    : [];
  const launches: IPreparedFlights["launches"][number][] = [];
  const interactions: Reader.IInteraction[] = [];
  const paths: IPath[] = [];
  const receipts = new Map<string, { launch: typeof launches[number]["launch"]; end: number; dragSpeedBound?: number }>();
  const errors: IAutoMovieCompilerFinding[] = [];
  for (
    const release of
    relays.length ? [...releases.values(), ...relays] : releases.values()
  ) {
    const { prop, row, time } = release;
    const { performer, action, occurrence } = row;
    const retained = bodies?.get(prop);
    const body: ReturnType<typeof flightBody> = retained
      ? { success: true, value: retained }
      : flightBody(snapshot, prop, request);
    if (!body.success) {
      errors.push(...body.errors);
      continue;
    }
    if (
      body.value.body?.drag &&
      release.props.aim.type !== "velocity" &&
      release.props.aim.type !== "inherit"
    ) {
      errors.push(...motionFailure("motion.flight", "service", prop, "a drag-free aim or a measured launch velocity",
        "The inverse launch law assumes constant acceleration.", [...occurrence.path, "aim"]).errors);
      continue;
    }
    const returned = release.props.aim.type === "rebound"
      ? prepareRebound(release, reader, body.value)
      : undefined;
    if (returned && !returned.success) return returned;
    const landing = returned?.value;
    const held = release.props.aim.type === "inherit"
      ? carriedMotion(release, reader, body.value)
      : undefined;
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
    } } : release, reader, releases, body.value.sphere);
    if (!launch.success) {
      errors.push(...launch.errors);
      continue;
    }
    if (landing) launch.value.rebound = landing.rebound;
    const index: typeof timing.calls[number] | undefined = timing.calls.find(
      (call) => timing.performers[call.index] === performer && call.action === action,
    );
    const event: Reader.IInteraction = {
      id: JSON.stringify(["release", performer, prop, time]),
      kind: "release",
      source: "scriptedCue",
      filmSecond: time,
      actor: performer,
      object: prop,
      target: null,
      actionIndex: index?.ordinal ?? null,
      occurrence,
      reaction: null,
      point: launch.value.point,
      velocity: launch.value.velocity,
      normal: null,
      impulse: null,
      force: null,
      exit: null,
      ...(body.value.body && { mass: body.value.body.mass }),
    };
    if (snapshot.releaseOnly) {
      interactions.push(event);
      receipts.set(event.id, { launch: launch.value, end: time });
      continue;
    }
    let caught: number | undefined = landing?.caught ?? release.caught;
    for (const { intercept } of timing.humans ?? []) {
      if (!intercept) continue;
      const { against, prop: object } = intercept.part.props;
      if (
        object !== prop ||
        against.performer !== performer ||
        against.action !== action
      )
        continue;
      if (caught !== undefined)
        return motionFailure("motion.intercept", "conflict", prop, "a single receiver per release",
          "More than one receiver claims this flight.");
      if (
        intercept.release &&
        !sameRelease(intercept.release, event, launch.value)
      )
        return motionFailure("motion.intercept", "timing", prop, "a stable release before reception",
          "The full performance changed the launch used by the receiver.");
      if (!intercept.release) {
        const { after } = intercept.part.props;
        if (
          typeof after !== "number" ||
          !(after >
          0) ||
          time + after !== intercept.clock.caught
        )
          return motionFailure("motion.intercept", "timing", prop, "the named release plus the meeting delay",
            "The placed catch disagrees with the launch time.", ["after"]);
      }
      if (
        body.value.body?.drag &&
        typeof intercept.part.props.after !== "number"
      )
        return motionFailure("motion.intercept", "service", prop, "a timed reception under drag",
          "The crossing clock assumes constant horizontal velocity.", ["after"]);
      caught = intercept.clock.caught;
    }
    // Stop at an authored strike as well. The incoming left limit
    // supplies the measured ball frame for the next launch.
    for (const action of timing.humans ?? []) for (const part of action.parts) {
      if (
        part.type !== "custodyStrike" ||
        part.props.prop !== prop ||
        action.row === row
      )
        continue;
      const hit = action.row.instants.find(
        (mark) => mark.name === part.props.time,
      )?.filmSecond;
      if (
        hit === undefined ||
        hit <= time ||
        hit > action.row.interval.end ||
        hit >= timing.interval.end
      )
        continue;
      if (caught !== undefined)
        return motionFailure("motion.flight", "conflict", prop, "one terminal contact per flight",
          "A strike competes with another claim on the incoming ball.");
      caught = hit;
    }
    // The left limit at catch is the last incoming sample. Searching the
    // uncut leg could invent a later landing on an already captured ball.
    const end = caught ?? timing.interval.end;
    const trajectory = prepareTrajectory(
      launch.value,
      body.value,
      event,
      end,
      floor,
      carried,
    );
    if (!trajectory.success) {
      errors.push(...trajectory.errors);
      continue;
    }
    let resolvedTrajectory: ITrajectory = trajectory.value;
    if (body.value.sphere && fixedObstacles.length) {
      const hitLimit = trajectory.value.interactions[1]?.filmSecond ?? end;
      const propHit = firstPropHit(
        fixedObstacles,
        prop,
        body.value.sphere,
        trajectory.value,
        time,
        hitLimit,
      );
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
        const stopRotation = propHit.state.rotation
          ? { ...propHit.state.rotation }
          : undefined;
        const baseRead = trajectory.value.read;
        resolvedTrajectory = {
          interactions: [event, hitEvent],
          dragSpeedBound: trajectory.value.dragSpeedBound,
          read(instant) {
            if (
              instant.filmSecond > propHit.time || (instant.filmSecond === propHit.time && instant.side !== "left")
            )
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
    receipts.set(event.id, {
      launch: flight,
      end: resolvedTrajectory.interactions[1]?.filmSecond ?? end,
      dragSpeedBound: resolvedTrajectory.dragSpeedBound,
    });
    // ECMAScript array length must be strictly below 2^32. Avoid passing
    // event counts as function argument counts when a take is long.
    if (
      interactions.length + resolvedTrajectory.interactions.length >=
      0x1_0000_0000
    )
      return motionFailure("motion.flight", "range", prop, "a representable interaction list",
        "The combined flight receipts exceed array capacity.");
    for (const item of structuredClone(resolvedTrajectory.interactions))
      interactions.push(item);
  }
  if (errors.length) return { success: false, errors, value: null };
  return { success: true, value: {
    releases: receipts, launches, interactions: interactions.sort((a, b) => a.filmSecond - b.filmSecond),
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
