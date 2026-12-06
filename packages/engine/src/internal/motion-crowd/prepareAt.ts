import type { ISteerCrowdAtResult } from "./ISteerCrowdAtResult";
import type { ISteerCrowdTrajectory } from "./ISteerCrowdTrajectory";

/**
 * A reader of one agent's place and velocity.
 *
 * The agent's block `[x, z, vx, vz]` of the stacked crowd state starts at
 * `4 * slot`; a read evaluates those four components and no other agent's.
 */
export function prepareAt(
  trajectory: Pick<ISteerCrowdTrajectory, "slice">,
  slot: number,
): (t: number) => ISteerCrowdAtResult {
  const read: (t: number) => number[] = trajectory.slice(4 * slot, 4);
  return (t: number): ISteerCrowdAtResult => {
    const state: number[] = read(t);
    return {
      position: { x: state[0]!, y: 0, z: state[1]! },
      velocity: { x: state[2]!, y: 0, z: state[3]! },
    };
  };
}
