import { segmentShare } from "../segment-geometry/segmentShare";
import { garmentProductScale } from "./garmentProductScale";

/** Project a chart offset on an edge in common units before forming either dot product. */
export function garmentSegmentShare(x: number, y: number, dx: number, dy: number): number {
  const size: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(dx), Math.abs(dy));
  const scale: number = garmentProductScale(size);
  const u: number = dx * scale;
  const v: number = dy * scale;
  return segmentShare(x * scale * u + y * scale * v, u * u + v * v);
}
