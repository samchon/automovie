import { weldDistance } from "./weldDistance";

/** Distance within which two of these packed XYZ positions are one point. */
export function meshWeldDistance(positions: ArrayLike<number>): number {
  let reach: number = 0;
  for (let i: number = 0; i < positions.length; ++i) {
    const coordinate: number = Math.abs(positions[i]!);
    if (coordinate > reach) reach = coordinate;
  }
  return weldDistance(reach);
}
