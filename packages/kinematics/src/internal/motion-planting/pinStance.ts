import type {
  IAutoMoviePinStanceTargets,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { constraintResult } from "../rig/constraintResult";
import { preparePinLegs } from "./preparePinLegs";

export function pinStance(
  input: IAutoMoviePinStanceTargets.IProps,
): ReturnType<Motion["author"]["pinStance"]> {
  return constraintResult("$input", () => {
    const { times, resolved, openingTargets, tolerance } = input;
    if (times.length !== resolved.length || !Number.isFinite(tolerance) || tolerance < 0 ||
        times.some((t, i) => !Number.isFinite(t) || (i > 0 && t <= times[i - 1]!)))
      throw new RangeError("Expected one pose per increasing time and a nonnegative contact tolerance.");
    return preparePinLegs(input)(times)(resolved, openingTargets);
  });
}
