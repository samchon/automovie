import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IState as IDampedOscillatorState } from "../secondary-motion/damped-oscillator/IState";
import { prepareDampedOscillator } from "../secondary-motion/damped-oscillator/prepareDampedOscillator";
import type { IAdvance } from "./IAdvance";
import type { ILine } from "./ILine";
import type { IPrepareAdvance } from "./IPrepareAdvance";

/**
 * Bind the initial state and drive line to an elapsed-seconds reader.
 */
export function prepareAdvance(
  omega: number,
  damping: number,
): IPrepareAdvance {
  const prepareResponse: (
    state: IDampedOscillatorState,
    alpha: IAutoMovieVector3,
    beta: IAutoMovieVector3,
  ) => IAdvance = prepareDampedOscillator(omega, damping);
  return (state: IDampedOscillatorState, line: ILine): IAdvance =>
    prepareResponse(
      state,
      { x: line.start, y: 0, z: 0 },
      { x: line.slope, y: 0, z: 0 },
    );
}
