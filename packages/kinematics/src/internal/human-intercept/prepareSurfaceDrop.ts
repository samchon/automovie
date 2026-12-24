import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { retainedPropsOf } from "../performance/retainedProps";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import { flightBody } from "../projectile-flight/flightBody";
import { prepareTrajectory } from "../projectile-flight/prepareTrajectory";
import { preparedFloor } from "../projectile-flight/preparedFloor";
import type { IInterceptBinding } from "./IInterceptBinding";
import type { IInterceptPlan } from "./IInterceptPlan";

/** Continue from the incoming limit of a non-carrying stop, with zero initial speed. */
export function prepareSurfaceDrop(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request: Pick<IAutoMovieCompilerRequest, "model" | "environment"> | undefined,
  { action, performer, occurrence, start, part, clock: { secured }, terminal }: IInterceptBinding,
  plan: IInterceptPlan,
): IAutoMovieResult<IPreparedFlights, IAutoMovieCompilerFinding, null> {
  const { prop } = part.props;
  const frame = plan.placed(prop, { filmSecond: secured, side: "left" });
  if (!frame) return motionFailure("motion.intercept", "reference", prop, "a measured stop",
    "The departing ball has no frame at the end of the give.");
  const retained = retainedPropsOf(reader)?.bodies?.get(prop);
  const body: ReturnType<typeof flightBody> = retained
    ? { success: true, value: retained }
    : flightBody(snapshot, prop, request);
  if (!body.success) return body;
  const launch: IAutoMovieMotionPropLaunch = {
    prop,
    time: secured - start,
    point: frame.position,
    rotation: frame.rotation,
    velocity: { x: 0, y: 0, z: 0 },
    sphere: body.value.sphere,
  };
  const { timing } = snapshot;
  const call = timing.calls.find(
    (row) => timing.performers[row.index] === performer && row.action === action,
  );
  const event: Reader.IInteraction = {
    id: `release:${performer.length}:${performer}:${prop.length}:${prop}:${secured === 0 ? 0 : secured}`,
    kind: "release",
    source: "scriptedCue",
    filmSecond: secured,
    actor: performer,
    object: prop,
    target: null,
    actionIndex: call?.ordinal ?? null,
    occurrence,
    reaction: null,
    point: launch.point,
    velocity: launch.velocity,
    normal: null,
    impulse: null,
    force: null,
    exit: null,
    ...(body.value.body && { mass: body.value.body.mass }),
  };
  const trajectory = prepareTrajectory(
    launch,
    body.value,
    event,
    terminal,
    request && preparedFloor(snapshot, request.environment),
  );
  if (!trajectory.success) return trajectory;
  const path = trajectory.value;
  return {
    success: true,
    value: {
      releases: new Map([
        [
          event.id,
          {
            launch,
            end: path.interactions[1]?.filmSecond ?? terminal,
            dragSpeedBound: path.dragSpeedBound,
          },
        ],
      ]),
      launches: [{ performer, action, launch }],
      interactions: path.interactions,
      read: (instant) =>
        instant.filmSecond < secured || (instant.filmSecond === secured && instant.side === "left")
          ? []
          : [{ prop, state: path.read(instant) }],
    },
  };
}
