import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IAerialClock } from "./IAerialClock";
import type { aerialBounds } from "./aerialBounds";

type Bounds = NonNullable<ReturnType<typeof aerialBounds>["value"]>;

/** Lay the shapes of a flight on its clock, as keys between its release and its touchdown. */
export function aerialKeys(
  { flight, times, release, touch }: Bounds,
  clock: IAerialClock,
  row: Reader.IAction,
): Result<{
  readonly keys: readonly Base.ISupportKey<string>[];
  /** The action's instants and those of the shapes. */
  readonly instants: readonly Reader.IAnchor[];
}, Finding, null> {
  const instants: Reader.IAnchor[] = [...row.instants];
  if (!flight) return { success: true, value: { keys: [], instants } };
  if (flight.type === "flightFall") return { success: true, value: { keys: flight.props.keys ?? [], instants } };
  const fail = (field: string, reason: string) =>
    motionFailure("motion.aerial", "timing", row.action, "ordered shapes inside the flight", reason, ["props", field]);
  const { start, end, shape, arrival, closed, open } = flight.props;
  const keys: Base.ISupportKey<string>[] = [];
  let last: number = release;
  if (shape) {
    const close = closed === undefined ? release + clock.anchors.closed! : times.get(closed);
    const opened = open === undefined ? release + clock.anchors.opened! : times.get(open);
    if (close === undefined || opened === undefined || release >= close || close >= opened || opened >= touch)
      return fail("closed", "The held posture must fit inside the flight.");
    instants.push({ name: "closed", filmSecond: close }, { name: "opened", filmSecond: opened });
    keys.push({ time: "closed", posture: shape, stop: true }, { time: "opened", posture: shape, stop: true });
    last = opened;
  }
  if (arrival) {
    const posture = { joints: arrival.shape.joints };
    const arriving: number = touch - arrival.held;
    if (arrival.held <= 0 || arriving <= last)
      return fail("arrival", "The arrival shape must be reached after the flight's earlier postures.");
    instants.push({ name: "arriving", filmSecond: arriving });
    keys.push({ time: "arriving", posture, stop: true }, { time: end, posture, stop: true });
  } else if (shape) keys.push({ time: end, posture: "entered", stop: true });
  if (keys.length) keys.unshift({ time: start, posture: "entered", stop: true });
  return { success: true, value: { keys, instants } };
}
