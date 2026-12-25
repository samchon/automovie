import type {
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitRegionRings } from "./admitRegionRings";

/** The first defect of a region by {@link admitRegionRings}, or null without one. */
export function planarRegionFailure(
  region: IAutoMoviePlanarRegion,
  label: string,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null {
  const admitted: ReturnType<typeof admitRegionRings> = admitRegionRings(
    region,
    label,
  );
  return admitted.success ? null : admitted;
}
