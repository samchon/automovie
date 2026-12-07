import type { IState as IDampedOscillatorState } from "./IState";

export function assemble(
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
): IDampedOscillatorState {
  return {
    value: { x: x[0], y: y[0], z: z[0] },
    rate: { x: x[1], y: y[1], z: z[1] },
  };
}
