import type { IWallRun } from "./IWallRun";

/** The two ends of a wall along it, at a place of its cross-section in its own frame. */
export function wallReach(
  { ends: [first, last], length }: Pick<IWallRun, "ends" | "length">,
  y: number,
  z: number,
): [number, number] {
  return [first.y * y + first.z * z, length + last.y * y + last.z * z];
}
