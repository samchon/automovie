import type { IAutoMovieMotionOscillator } from "@automovie/interface";

import { hyperbolic } from "./hyperbolic";
import { omega } from "./omega";

/**
 * Seconds for the slowest exponential to decay to the supplied share.
 */
export function oscillatorSettling(
  props: IAutoMovieMotionOscillator.ISettling,
): number {
  const w: number = omega(props);
  const zeta: number = props.damping;
  const decay: number =
    zeta <= 1 ? zeta * w : w / zeta / (1 + hyperbolic(zeta) / zeta);
  return decay === 0 ? Infinity : -Math.log(props.share) / decay;
}
