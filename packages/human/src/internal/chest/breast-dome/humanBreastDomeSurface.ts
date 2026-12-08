import type {
  IAutoMovieHumanBreastDome,
  IAutoMovieHumanTrunkFeature,
} from "@automovie/interface";

import { humanTrunkFeatureFrameBody } from "../../trunk/trunk-feature-frame/humanTrunkFeatureFrameBody";

/**
 * The dome's surface as a grid of body points, rows along the up axis and
 * columns along the lateral axis, for drawing the piece alone.
 *
 * @param feature The dome.
 * @param rows Samples along up, at least 2.
 * @param columns Samples along lateral, at least 2.
 * @returns Body points, mm.
 */
export function humanBreastDomeSurface(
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

          return humanTrunkFeatureFrameBody(
            feature.frame,
            u,
            v,
            feature.height(u, v),
          );
        },
      ),
  );
}
