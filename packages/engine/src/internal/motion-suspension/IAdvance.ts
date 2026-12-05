import type { IState as IDampedOscillatorState } from "../secondary-motion/damped-oscillator/IState";

/**
 * The exact state at seconds from the interval start.
 */
export type IAdvance = (t: number) => IDampedOscillatorState;
