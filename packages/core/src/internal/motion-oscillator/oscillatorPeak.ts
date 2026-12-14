import type { IAutoMovieMotionOscillator } from "@automovie/interface";

import { omega } from "./omega";
import { peakInRadians } from "./peakInRadians";

/**
 * Find the first turning point after release at unit rate from zero displacement.
 */
export function oscillatorPeak(
  props: IAutoMovieMotionOscillator.ISpring,
): IAutoMovieMotionOscillator.IPeak {
  const w: number = omega(props);
  const zeta: number = props.damping;
  const scaled: number = peakInRadians(zeta);
  return {
    time: scaled / w,
    // At the peak the sine or hyperbolic sine equals its frequency factor.
    reach: Math.exp(-zeta * scaled) / w,
  };
}
