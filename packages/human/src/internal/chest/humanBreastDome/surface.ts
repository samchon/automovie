import type { IAutoMovieHumanBreastDome, IAutoMovieHumanTrunkFeature } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatureFrame } from "../../../generation/AutoMovieHumanTrunkFeatureFrame";

export function surface(
  feature: IAutoMovieHumanTrunkFeature,
  rows: number,
  columns: number,
): IAutoMovieHumanBreastDome.SurfaceResult {
  return Array.from(
    { length: rows },
    (_: unknown, i: number): [number, number, number][] =>
      Array.from(
        { length: columns },
        (__: unknown, j: number): [number, number, number] => {
          const u: number =
            feature.reach.u[0] +
            ((feature.reach.u[1] - feature.reach.u[0]) * j) / (columns - 1);
          const v: number =
            feature.reach.v[0] +
            ((feature.reach.v[1] - feature.reach.v[0]) * i) / (rows - 1);

          return AutoMovieHumanTrunkFeatureFrame.body(
            feature.frame,
            u,
            v,
            feature.height(u, v),
          );
        },
      ),
  );
}
