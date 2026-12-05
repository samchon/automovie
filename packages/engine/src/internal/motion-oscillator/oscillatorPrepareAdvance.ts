import type { IAutoMovieMotionOscillator } from "@automovie/interface";
import { prepareDampedOscillator } from "../secondary-motion/damped-oscillator/prepareDampedOscillator";

import { omega } from "./omega";
import { ZERO } from "../vectors/vector3/ZERO";

/**
 * Prepare the free response from the supplied initial state.
 */
export function oscillatorPrepareAdvance(
  props: Omit<IAutoMovieMotionOscillator.IAdvance, "time">,
): (t: number) => IAutoMovieMotionOscillator.IState {
  const w: number = omega(props);
  const { state, damping } = props;
  return prepareDampedOscillator(w, damping)(
    state,
    ZERO,
    ZERO,
  );
}
