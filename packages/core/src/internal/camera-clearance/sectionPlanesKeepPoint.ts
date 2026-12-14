import type {
  IAutoMovieSectionPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sectionPlaneDistance } from "./sectionPlaneDistance";

export function sectionPlanesKeepPoint(
  planes: readonly IAutoMovieSectionPlane[],
  point: IAutoMovieVector3,
): boolean {
  return planes.every(
    (plane: IAutoMovieSectionPlane): boolean =>
      sectionPlaneDistance(plane, point) <= 0,
  );
}
