import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IFloor } from "./IFloor";
import { bindReleases } from "./bindReleases";
import { flightBody } from "./flightBody";
import { prepareLaunch } from "./prepareLaunch";
import { type ITrajectory, prepareTrajectory } from "./prepareTrajectory";

export interface IPreparedFlights {
  readonly launches: readonly {
    readonly performer: string;
    readonly action: string;
    readonly launch: IAutoMovieMotionPropLaunch;
  }[];
  readonly interactions: readonly Reader.IInteraction[];
  read(instant: Reader.IInstant): readonly Reader.IFlight[];
}

function preparedFloor(
  { environment, selection }: IPerformanceSnapshot, service: IAutoMovieCompilerEnvironment,
): IFloor | undefined {
  if (!environment) return undefined;
  const key: IAutoMovieCompilerEnvironment.IKey = {
    target: "environment", id: environment.id, scope: environment.type === "reference" ? environment.scope
      : [...(selection.scope ?? []), { type: "performance", id: selection.id }],
  };
  return {
    within: (bound) => service.collisionWithin({ environment: key, bound }),
    at: (point) => service.ground({ environment: key, ...point }),
  };
}

/** Prepare once against the complete kinematic clock, before any playback cut. */
export function prepareFlights(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request?: Pick<IAutoMovieCompilerRequest, "model" | "environment">,
): IAutoMovieResult<IPreparedFlights, IAutoMovieCompilerFinding, null> {
  const { timing } = snapshot;
  const releases = bindReleases(timing.humans ?? [], reader);
  if (!releases.success) return releases;
  if (releases.value.size && snapshot.environment && !request)
    return motionFailure("motion.flight", "service", snapshot.environment.id, "the environment collision reader",
      "A placed release requires its environment's measured geometry.");
  const floor = releases.value.size && request ? preparedFloor(snapshot, request.environment) : undefined;
  const launches: IPreparedFlights["launches"][number][] = [];
  const interactions: Reader.IInteraction[] = [];
  const paths: { prop: string; time: number; trajectory: ITrajectory }[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const release of releases.value.values()) {
    const { prop, row, time } = release;
    const { performer, action, occurrence } = row;
    const body = flightBody(snapshot, prop, request);
    if (!body.success) {
      errors.push(...body.errors);
      continue;
    }
    const launch = prepareLaunch(release, reader, releases.value, body.value.sphere);
    if (!launch.success) {
      errors.push(...launch.errors);
      continue;
    }
    const index = timing.calls.find((call) => timing.performers[call.index] === performer && call.action === action);
    const event: Reader.IInteraction = {
      id: JSON.stringify(["release", performer, prop, time]), kind: "release", source: "scriptedCue",
      filmSecond: time, actor: performer, object: prop, target: null, actionIndex: index?.ordinal ?? null,
      occurrence, reaction: null, point: launch.value.point, velocity: launch.value.velocity,
      normal: null, impulse: null, force: null, exit: null,
      ...(body.value.body && { mass: body.value.body.mass }),
    };
    const trajectory = prepareTrajectory(launch.value, body.value, event, timing.interval.end, floor);
    if (!trajectory.success) {
      errors.push(...trajectory.errors);
      continue;
    }
    paths.push({ prop, time, trajectory: trajectory.value });
    launches.push({ performer, action, launch: structuredClone(launch.value) });
    interactions.push(...structuredClone(trajectory.value.interactions));
  }
  if (errors.length) return { success: false, errors, value: null };
  return { success: true, value: {
    launches, interactions: interactions.sort((a, b) => a.filmSecond - b.filmSecond),
    read(instant) {
      const flights: Reader.IFlight[] = [];
      for (const { prop, time, trajectory } of paths)
        if (time < instant.filmSecond || (time === instant.filmSecond && instant.side !== "left"))
          flights.push({ prop, state: trajectory.read(instant) });
      return flights;
    },
  } };
}
