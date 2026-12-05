import type {
  IAutoMovieSubdivisionParameter,
  IAutoMovieSurfaceCage,
} from "@automovie/interface";

import { readSurfaceFaceCoordinates } from "../mesh-sweep/readSurfaceFaceCoordinates";
import type { IFacePoint } from "./IFacePoint";
import { invertBilinearFace } from "./invertBilinearFace";
import { SURFACE_CHART_NORMALIZE_BELOW } from "./SURFACE_CHART_NORMALIZE_BELOW";
import { withinFaceSlack } from "./withinFaceSlack";

/** Map a patch-local point to its subdivision parameter in the cage. */
export function locateCagePatchParameter(
  cage: IAutoMovieSurfaceCage,
  patch: number,
  grid: IAutoMovieSurfaceCage.IPatch,
  s: number,
  t: number,
): IAutoMovieSubdivisionParameter {
  for (const face of grid.faces) {
    const corners = readSurfaceFaceCoordinates(
      cage,
      face,
      "surface coordinate",
    );
    if (corners[0].patch !== patch)
      throw new Error(
        `surface coordinate face ${face} belongs to another patch`,
      );
    const minS: number = Math.min(
        corners[0].s,
        corners[1].s,
        corners[2].s,
        corners[3].s,
      ),
      maxS: number = Math.max(
        corners[0].s,
        corners[1].s,
        corners[2].s,
        corners[3].s,
      ),
      minT: number = Math.min(
        corners[0].t,
        corners[1].t,
        corners[2].t,
        corners[3].t,
      ),
      maxT: number = Math.max(
        corners[0].t,
        corners[1].t,
        corners[2].t,
        corners[3].t,
      );
    const width: number = maxS - minS,
      height: number = maxT - minT;
    if (width === 0 || height === 0) continue;
    const relativeS: number = (s - minS) / width,
      relativeT: number = (t - minT) / height;
    if (!withinFaceSlack(relativeS) || !withinFaceSlack(relativeT)) continue;
    const scaled: boolean =
      width < SURFACE_CHART_NORMALIZE_BELOW ||
      height < SURFACE_CHART_NORMALIZE_BELOW;
    const c: readonly IFacePoint[] = scaled
      ? corners.map(
          (p): IFacePoint => ({
            s: (p.s - minS) / width,
            t: (p.t - minT) / height,
          }),
        )
      : corners;
    const found = invertBilinearFace(
      c,
      scaled ? relativeS : s,
      scaled ? relativeT : t,
      scaled ? 1 : width,
      scaled ? 1 : height,
    );
    if (found !== null) return { face, corner: null, ...found };
  }
  throw new Error(
    `surface coordinate (${s}, ${t}) lies on no face of patch ${grid.name}`,
  );
}
