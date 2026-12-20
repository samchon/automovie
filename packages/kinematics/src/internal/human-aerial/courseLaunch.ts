import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanFlightCourse as Course,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IAerialInput } from "./IAerialInput";

// Drake a09e1934 multibody/benchmarks/free_body/free_body.cc:115-128,
// test/multibody_plant_free_body_test.cc:92-117. Split at zero vertical
// velocity, or invert the displacement directly for a prescribed duration.
export function courseLaunch(
  input: IAerialInput,
  course: Course,
  delta: Vector,
  gravity: number,
  push: number,
) {
  const { apex, duration, travel, end } = course;
  if ((apex === undefined) === (duration === undefined) || (travel && (end || !input.velocity)))
    return null;
  function size(name: "legLength" | "hipHeight" | "stature"): number | undefined {
    if (name !== "legLength") return input.measure?.(name);
    const thigh: number | undefined = input.measure?.("thigh");
    const shank: number | undefined = input.measure?.("shank");
    return thigh && shank ? thigh + shank : undefined;
  }
  let seconds: number;
  let y: number;
  if (apex !== undefined) {
    let rise: number;
    if (typeof apex === "number") rise = apex;
    else {
      if (!(apex.share >= 0)) return null;
      if (apex.type === "leg-length") {
        const leg: number | undefined = size("legLength");
        if (!leg) return null;
        rise = apex.share * leg;
      } else {
        if (!(apex.hipHeight >= 0)) return null;
        const hip: number | undefined = apex.hipHeight === 0 ? 0 : size("hipHeight");
        if (hip === undefined) return null;
        rise = apex.hipHeight * hip + apex.share * Math.hypot(delta.x, delta.z);
      }
    }
    if (!(rise > 0 && rise >= delta.y && gravity > 0)) return null;
    const up: number = Math.sqrt(rise / (gravity / 2));
    seconds = up + Math.sqrt((rise - delta.y) / (gravity / 2));
    y = gravity * up;
  } else if (duration !== undefined) {
    if (typeof duration === "number") seconds = duration;
    else {
      const length: number | undefined = size(duration.by);
      if (!(length && length > 0 && duration.reference > 0)) return null;
      // Froude scaling specified by IAutoMovieMotionHumanPhasesScaled.
      seconds = duration.duration * Math.sqrt(length / duration.reference);
    }
    y = delta.y / seconds + (gravity / 2) * seconds;
  } else return null;
  // Uniform horizontal acceleration from rest to launch contributes half
  // the release speed times the push duration. An entered run keeps its speed.
  const interval: number = seconds + push / 2;
  const velocity: Vector = travel
    ? { x: input.velocity!.x, y, z: input.velocity!.z }
    : { x: delta.x / interval, y, z: delta.z / interval };
  if (!(seconds > 0 && interval <= Number.MAX_VALUE && V.length(velocity) <= Number.MAX_VALUE)) return null;
  return { seconds, velocity };
}
