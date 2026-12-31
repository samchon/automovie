import { dot } from "../vectors/vector3/dot";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";

/** Give the coefficients of the squared length over the share, with half of the linear one. */
export function squareOfCarrier(
  { start, along }: Pick<ISurfaceCarrier, "start" | "along">,
): readonly [square: number, half: number, constant: number] {
  return [dot(along, along), dot(start, along), dot(start, start)];
}
