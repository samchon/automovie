import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieSolveHalfPlaneProgram,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanBalanceAlong,
} from "../../balance-reading/prepareHumanBalanceAlong";

/**
 * Aim the mass centre at the centroid of the set hull while preserving the
 * old directional reaches. Each hull edge moves inward by the greatest
 * outward projection of those reaches. The original hull stays hard if the
 * inset has no feasible point.
 */
export function braceSupportShift(
  entry: IAutoMovieMotionHumanBalance.ISupport,
  set: IAutoMovieMotionHumanBalance.ISupport,
  left: IAutoMovieVector3,
  back: IAutoMovieVector3,
  radius: number,
): IAutoMovieVector3 {
  const hull: IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D()(set.points);
  if (hull.length < 3) return { x: 0, y: 0, z: 0 };
  const reaches: IAutoMovieVector3[] = [];
  for (const direction of [
    left,
    AutoMovieEngineVector3.scale(left, -1),
    back,
  ]) {
    const margin: number = prepareHumanBalanceAlong(entry.points, direction)(
      entry.centre,
    );
    if (margin > 0)
      reaches.push(
        AutoMovieEngineVector3.scale(
          direction,
          margin + AutoMovieEngineFilmTolerance.SLIP,
        ),
      );
  }
  const boundary: IAutoMovieSolveHalfPlaneProgram.ILine[] = [];
  const inset: IAutoMovieSolveHalfPlaneProgram.ILine[] = [];
  let areaTwice: number = 0;
  let momentX: number = 0;
  let momentZ: number = 0;
  for (const [i, start] of hull.entries()) {
    const end: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    const length: number = Math.hypot(end.x - start.x, end.z - start.z);
    const x: number = (end.x - start.x) / length;
    const z: number = (end.z - start.z) / length;
    const outward: number = Math.max(
      0,
      ...reaches.map((reach) => z * reach.x - x * reach.z),
    );
    const direction: IAutoMovieSolveHalfPlaneProgram.IPoint = { x, y: z };
    const point: IAutoMovieSolveHalfPlaneProgram.IPoint = {
      x: start.x - set.centre.x,
      y: start.z - set.centre.z,
    };
    // Signed triangles about the trial mass centre give the area centroid.
    const nextX: number = end.x - set.centre.x;
    const nextZ: number = end.z - set.centre.z;
    const twice: number = point.x * nextZ - point.y * nextX;
    areaTwice += twice;
    momentX += twice * (point.x + nextX);
    momentZ += twice * (point.y + nextZ);
    boundary.push({ point, direction });
    inset.push({
      point: { x: point.x - z * outward, y: point.y + x * outward },
      direction,
    });
  }
  if (areaTwice <= 0) return { x: 0, y: 0, z: 0 };
  const { point }: IAutoMovieSolveHalfPlaneProgram.IResult =
    AutoMovieEngineMath.solveHalfPlaneProgram(
      [...boundary, ...inset],
      radius,
      { x: momentX / (3 * areaTwice), y: momentZ / (3 * areaTwice) },
      boundary.length,
    );
  return { x: point.x, y: 0, z: point.y };
}
