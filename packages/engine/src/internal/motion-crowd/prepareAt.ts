import type { ISteerCrowdAtResult } from "./ISteerCrowdAtResult";

/**
 * A reader of one agent's place and velocity.
 */
export function prepareAt(
  sampleState: (t: number) => readonly number[],
  slot: number,
): (t: number) => ISteerCrowdAtResult {
  const first: number = 4 * slot;
  return (t: number): ISteerCrowdAtResult => {
    const state: readonly number[] = sampleState(t);
    return {
      position: { x: state[first]!, y: 0, z: state[first + 1]! },
      velocity: { x: state[first + 2]!, y: 0, z: state[first + 3]! },
    };
  };
}
