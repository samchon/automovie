import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameDerived,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { ITimed } from "../leg-solving/ITimed";

/** Greatest share by which the sum and the difference of two seconds may be rounded. */
const ROUNDING: number = 4 * Number.EPSILON;

/** When a frame is read, or `null` if it follows the current pose. */
export function frameSecond(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  frame: IAutoMovieResolvedFrameDerived,
  second: number,
  side: AutoMovieCompilerSide,
): AutoMovieKinematicsFrameReading.IDelayed | null {
  const { rule, moment } = frame;
  if (rule.type === "held")
    return { second: seconds[moment]!, side: "left", stands: true };
  if (rule.type !== "delayed") return null;
  const ago: number = second - rule.seconds;
  // A knot is a sum of two seconds. Its difference misses the moment by the rounding, and then one side would be read as the other.
  let then: number = ago;
  const radius = ROUNDING * Math.max(1, Math.abs(second));
  if (ago !== second) for (const time of seconds) {
    if (!(Math.abs(time - ago) <= radius)) continue;
    if (time === ago || (then !== ago && then !== time)) {
      then = ago;
      break;
    }
    then = time;
  }
  return AutoMovieKinematicsFrameReading.delay(
    { ...frame, rule: { ...rule, seconds: 0 } },
    then,
    side,
    seconds[0]!,
    (body) => seconds[staging.bodies[body]!.from]!,
  );
}
