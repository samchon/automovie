import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as M,
} from "@automovie/geometry";
import type { IAutoMovieMotionTravelWings as Wings } from "@automovie/interface";

/** Pennycuick 1990, JEB 150:171. The two shoulders and both distal folds
 * share one harmonic stroke, even when a bound suspends the phase. */
export function prepareWings(wings: Wings) {
  const { mass, area, span, gravity = Gravity.STANDARD, density = 1.225, amplitude, mode } = wings;
  const rest = mode === "glide" || mode === "soar";
  const intermittent = mode === "flapBound" || mode === "flapGlide";
  const duty = intermittent ? wings.duty : 1;
  if (![mass, area, span, gravity, density].every((x) => x > 0 && Number.isFinite(x)) ||
      !duty || !(duty > 0 &&
        duty <= 1) || !(amplitude > 0 &&
        amplitude <= 180)) return null;
  const frequency = rest ? 0 : (wings.frequency ??
    1.08 * Math.cbrt(mass / density) * Math.sqrt(gravity) / (span * M.pow(area, 0.25)));
  const period = 1 / frequency / duty;
  if (!rest && !(period > 0 && Number.isFinite(period))) return null;
  return { wings, frequency, period, intermittent };
}
