import { planTrajectory } from "../motion-path/timing/planTrajectory";
import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";
import { prepareCompanionRoute } from "./prepareCompanionRoute";
import { prepareEntityClock } from "./prepareEntityClock";
import { prepareLeggedKeys } from "./prepareLeggedKeys";
import { prepareRoute } from "./prepareRoute";
import { prepareStrideClock } from "./prepareStrideClock";
import { prepareStrokeClock } from "./prepareStrokeClock";

export function prepareMovementClock(
  source: IEntityClock["source"], withers?: number, timing?: IStrideClock, vehiclePath?: IEntityClock.IInputs["trajectory"],
): IEntityClock | null {
  if (source.type === "entity") return prepareEntityClock(source);
  if (
    source.type === "leggedPose" ||
    source.type === "leggedAct" ||
    source.type === "leggedSpans"
  ) {
    const route = source.trajectory
      ? prepareRoute(source.trajectory)
      : undefined;
    if (route === null) return null;
    const posture = prepareLeggedKeys(source, route?.end);
    if (!posture) return null;
    const { keys } = posture;
    return {
      source,
      route,
      posture,
      start: keys[0]!.time,
      end: keys.at(-1)!.time,
      channels: [],
      instants: keys.map((key, i) => ({
        name: key.posture + (i + 1),
        time: key.time,
      })),
    };
  }
  if (source.type === "vehicle") {
    const { guide } = source;
    if (guide.type !== "trajectory" || guide.coasts?.length ||
        guide.cadence !== undefined || guide.surface?.type === "layer") return null;
    if (
      !vehiclePath &&
      guide.trajectory.kind !== "timed" &&
      guide.trajectory.transition !== undefined
    ) {
      const planned = planTrajectory(guide.trajectory);
      if (!planned.success) return null;
      vehiclePath = planned.value;
    }
    const clock = prepareEntityClock(
      {
        type: "entity",
        model: source.model,
        travels: source.travels,
        course: { type: "trajectory", trajectory: guide.trajectory },
      },
      vehiclePath,
    );
    if (!clock) return null;
    const vehicle = { ...clock, source };
    return guide.rowing ? prepareStrokeClock(vehicle, guide.rowing) : vehicle;
  }
  if (
    source.footing ||
    source.tail ||
    source.lean ||
    source.ground?.type === "layer"
  )
    return null;
  if (source.type === "footfalls" && ("type" in source.trajectory || source.lameness || source.figures?.length ||
      source.breath || source.pull || source.attention?.length || source.twitches?.length)) return null;
  const measured = source.type === "footfalls" ? source.body : undefined;
  if (measured && (!(measured.hip > 0 &&
    measured.withers > 0) || source.ground || source.neck ||
    !Number.isFinite(measured.hip) || !Number.isFinite(measured.withers))) return null;
  const companion = "type" in source.trajectory
    ? prepareCompanionRoute(source.trajectory)
    : undefined;
  if (companion === null) return null;
  const trajectory = companion?.trajectory ?? source.trajectory;
  if ("type" in trajectory) return null;
  const stride = timing ?? prepareStrideClock({ ...source, trajectory },
    measured?.tempo ?? source.tempo, measured?.withers ?? withers, companion);
  if (!stride) return null;
  return {
    start: stride.start,
    end: stride.end,
    instants: stride.instants,
    source,
    channels: [],
    route: stride.route,
    stride,
  };
}
