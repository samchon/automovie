import type {
  IAutoMovieMotionHumanFlightCourse as Course,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { scaledSeconds } from "../phase-clock/scaledSeconds";
import type { IAerialInput } from "./IAerialInput";

/** Resolve performer-scaled apex or duration and delegate ballistic launch to `@automovie/physics`. */
export function courseLaunch(
  input: IAerialInput,
  course: Course,
  delta: Vector,
  gravity: number,
  push: number,
) {
  const { apex, duration, travel, end } = course;
  if (
    (apex ===
    undefined) === (duration ===
    undefined) ||
    (travel &&
    (end ||
    !input.velocity))
  )
    return null;
  function size(
    name: "legLength" | "hipHeight" | "stature",
  ): number | undefined {
    if (name !== "legLength") return input.measure?.(name);
    const thigh: number | undefined = input.measure?.("thigh");
    const shank: number | undefined = input.measure?.("shank");
    return thigh && shank ? thigh + shank : undefined;
  }
  let rise: number | undefined;
  let seconds: number | undefined;
  if (apex !== undefined) {
    if (typeof apex === "number") rise = apex;
    else {
      if (apex.share < 0) return null;
      if (apex.type === "leg-length") {
        const leg: number | undefined = size("legLength");
        if (!leg) return null;
        rise = apex.share * leg;
      } else {
        if (apex.hipHeight < 0) return null;
        const hip: number | undefined = apex.hipHeight === 0
          ? 0
          : size("hipHeight");
        if (hip === undefined) return null;
        rise = apex.hipHeight * hip + apex.share * Math.hypot(delta.x, delta.z);
      }
    }
  } else if (duration !== undefined) {
    if (typeof duration === "number") seconds = duration;
    else {
      const scaled = scaledSeconds(duration, size(duration.by));
      if (typeof scaled !== "number" || !scaled) return null;
      seconds = scaled;
    }
  } else return null;

  return Air.solveBallisticLaunch({
    delta,
    gravity,
    pushDuration: push,
    rise,
    duration: seconds,
    enteredHorizontalVelocity: travel
      ? { x: input.velocity!.x, z: input.velocity!.z }
      : undefined,
  });
}
