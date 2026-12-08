import type { IState as IDampedOscillatorState } from "../secondary-motion/damped-oscillator/IState";

/**
 * A scalar oscillator state carried on the x component of the shared vector
 * oscillator.
 */
export function scalar(value: number, rate: number): IDampedOscillatorState {
  return { value: { x: value, y: 0, z: 0 }, rate: { x: rate, y: 0, z: 0 } };
}
