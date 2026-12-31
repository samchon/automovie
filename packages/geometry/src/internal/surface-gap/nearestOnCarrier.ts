import { addScaled } from "../vectors/vector3/addScaled";
import { length } from "../vectors/vector3/length";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import { squareOfCarrier } from "./squareOfCarrier";

/** Give the least length of the vector of a feature between two shares. */
export function nearestOnCarrier(one: ISurfaceCarrier, from: number, to: number): number {
  const [square, half] = squareOfCarrier(one);
  const share: number = square === 0 ? from : Math.max(from, Math.min(to, -half / square));
  return length(addScaled(one.start, one.along, share));
}
