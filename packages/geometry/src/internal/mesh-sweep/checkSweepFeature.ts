import type { IAutoMovieSweep } from "@automovie/interface";

/** Admit a finite sweep displacement feature. */
export function checkSweepFeature(
  f: IAutoMovieSweep.IFeature,
  index: number,
): void {
  if (!Number.isFinite(f.width) || f.width <= 0)
    throw new Error(`sweep feature ${index} width must be positive`);
  if (f.points.length < 2)
    throw new Error(`sweep feature ${index} needs at least two points`);
  f.points.forEach((p: IAutoMovieSweep.IFeaturePoint): void => {
    if (!Number.isFinite(p.at) || p.at < 0 || p.at > 1)
      throw new Error(
        `sweep feature ${index} point lies off the surface's domain`,
      );
  });
  if (
    f.type === "radius" &&
    f.points.some((
    p: IAutoMovieSweep.IRadiusPoint,
  ): boolean => !Number.isFinite(p.radius) || p.radius <= 0)
  )
    throw new Error(`sweep feature ${index} radius must be positive`);
}
