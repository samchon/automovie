import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

export function point(
  root: readonly number[],
  u: number,
  winding: number = 0,
): IAutoMovieHumanBodyRoots.PointResult {
  const [s, t, ds, dt] = AutoMovieEngineSplineCurve.evaluate(
    root,
    root.length / 2,
    u,
  );
  return [s, t + winding * u, ds, dt + winding];
}
