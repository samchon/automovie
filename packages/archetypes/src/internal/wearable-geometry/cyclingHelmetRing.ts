import type { IAutoMovieVector3 } from "@automovie/interface";

import { CYCLING_HELMET_SECTORS } from "./CYCLING_HELMET_SECTORS";

export function cyclingHelmetRing(
  height: number,
  scale: number,
  halfWidth: number,
  halfDepth: number,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (let sector: number = 0; sector < CYCLING_HELMET_SECTORS; ++sector) {
    const angle: number = (2 * Math.PI * sector) / CYCLING_HELMET_SECTORS;
    points.push({
      x: Math.cos(angle) * scale * halfWidth,
      y: height,
      z: Math.sin(angle) * scale * halfDepth,
    });
  }
  return points;
}
