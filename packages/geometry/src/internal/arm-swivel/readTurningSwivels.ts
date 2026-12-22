import type { ISwivelJointRead } from "../kinematics/swivel-readings/ISwivelJointRead";
import { sinusoidRoots } from "../swivel-arcs/sinusoidRoots";
import { sinusoidSlope } from "./sinusoidSlope";
import { sinusoidWinding } from "./sinusoidWinding";

/** Read the swivels where one decomposed angle turns back. */
export function readTurningSwivels(read: ISwivelJointRead): number[] {
  return sinusoidRoots(
    read.type === "middle"
      ? sinusoidSlope(read.sine)
      : sinusoidWinding(read.x, read.y),
  );
}
