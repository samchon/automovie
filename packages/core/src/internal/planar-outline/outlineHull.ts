import type {
  IAutoMovieOpeningProfile,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";

export function outlineHull(
  profile: IAutoMovieOpeningProfile,
): IAutoMoviePlanarPoint[] {
  const points: IAutoMoviePlanarPoint[] = profile.outline;
  const winding: number = profile.bulges?.some(
    (bulge: number): boolean => bulge !== 0,
  )
    ? measureDoubledPlanarArea(points)
    : 0;
  const hull: IAutoMoviePlanarPoint[] = [];
  for (let index: number = 0; index < points.length; ++index) {
    const from: IAutoMoviePlanarPoint = points[index]!;
    const to: IAutoMoviePlanarPoint = points[(index + 1) % points.length]!;
    hull.push(from);
    const bulge: number = profile.bulges?.[index] ?? 0;
    if (bulge === 0 || (bulge > 0 && winding > 0) || (bulge < 0 && winding < 0))
      continue;
    const dx: number = to.x - from.x;
    const dy: number = to.y - from.y;
    const chord: number = Math.hypot(dx, dy);
    // The sagitta of a bulged edge is half its chord times the bulge, and the
    // arc leans to the left of the edge's own direction for a positive bulge.
    const sagitta: number = (chord / 2) * bulge;
    const offsetX: number = (-dy / chord) * sagitta;
    const offsetY: number = (dx / chord) * sagitta;
    hull.push({ x: from.x + offsetX, y: from.y + offsetY });
    hull.push({ x: to.x + offsetX, y: to.y + offsetY });
  }
  return hull;
}
