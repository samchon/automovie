import { addScaled } from "../vectors/vector3/addScaled";
import { length } from "../vectors/vector3/length";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";

/** Give the greatest length of a vector that is linear in the share, which it has at an end. */
export function farthestOnCarrier(
  { start, along }: Pick<ISurfaceCarrier, "start" | "along">,
  from: number,
  to: number,
): number {
  return Math.max(length(addScaled(start, along, from)), length(addScaled(start, along, to)));
}
