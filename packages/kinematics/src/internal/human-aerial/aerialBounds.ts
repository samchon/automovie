import { AutoMovieGeometryOutwardIntervalOperations as Outward } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IAerialClock } from "./IAerialClock";

/**
 * Whether two placed instants enclose a prepared duration.
 *
 * Adding a film origin rounds both endpoints, so outward intervals decide.
 */
function lasts(from: number, to: number, duration: number): boolean {
  const interval = Outward.addOutwardIntervals(
    Outward.pointOutwardInterval(to),
    Outward.encloseOutwardInterval(-from, -from),
  );
  const slack = Outward.addOutwardIntervals(
    Outward.encloseOutwardInterval(
      interval[0] - Number.EPSILON * Math.abs(from), interval[1] + Number.EPSILON * Math.abs(to)),
    Outward.encloseOutwardInterval(-duration, -duration),
  );
  return slack[0] <= Number.EPSILON * duration && slack[1] >= -Number.EPSILON * duration;
}

/** Read the film seconds of a push, a flight and a landing, and check them against the prepared clock. */
export function aerialBounds({ parts, row }: IHumanAction, clock: IAerialClock): Result<{
  /** Film second by the name of its instant. */
  readonly times: ReadonlyMap<string, number>;
  readonly push?: Extract<IHumanAction.Part, { type: "flightTakeoff" }>;
  readonly flight?: Extract<IHumanAction.Part, { type: "flight" | "flightFall" }>;
  readonly landing?: Extract<IHumanAction.Part, { type: "flightLand" }>;
  readonly start: number;
  readonly release: number;
  readonly touch: number;
  readonly end: number;
  /** The last film second that is shown. */
  readonly cut: number;
}, Finding, null> {
  const { start, end: cut } = row.interval;
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const end = times.get("end");
  const push = parts.find((part) => part.type === "flightTakeoff");
  const flight = parts.find((part) => part.type === "flight" || part.type === "flightFall");
  const landing = parts.find((part) => part.type === "flightLand");
  const release = flight ? times.get(flight.props.start) : start;
  const touch = flight ? times.get(flight.props.end) : start;
  const fail = (field: string, reason: string) =>
    motionFailure("motion.aerial", "timing", row.action, "an ordered flight on the film clock", reason, ["props", field]);
  if (end === undefined || release === undefined || touch === undefined ||
      start > cut || cut > end || start > release || release > touch || touch > end ||
      (flight && release === touch) || (push && times.get(push.props.start) !== start) ||
      (landing && (times.get(landing.props.end) !== end || times.get(landing.props.time) !== touch)))
    return fail("time", "The action is missing a push, flight or landing boundary.");
  if (!lasts(release, touch, clock.seconds) ||
      (clock.pushSeconds !== undefined && !lasts(start, release, clock.pushSeconds)))
    return fail("end", "The placed clock changes the duration of the prepared trajectory.");
  if (flight?.type === "flightFall" && flight.props.open !== undefined) {
    const open = times.get(flight.props.open);
    if (open === undefined || !lasts(release, open, clock.anchors.deploy!))
      return fail("open", "The placed clock opens the canopy away from its height.");
  }
  return { success: true, value: { times, push, flight, landing, start, release, touch, end, cut } };
}
