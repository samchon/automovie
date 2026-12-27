import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/** Lay a ball around the box of the first node. */
export function encloseSurfaceGapNodes(
  nodes: Float64Array,
): Pick<ISurfaceGapBody, "centre" | "reach"> {
  const centre: Float64Array = new Float64Array(3);
  let square: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    centre[axis] = (nodes[axis]! + nodes[3 + axis]!) / 2;
    square += squareOf((nodes[3 + axis]! - nodes[axis]!) / 2);
  }
  return { centre, reach: Math.sqrt(square) };
}
