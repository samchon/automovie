import {
  type IAutoMoviePreparedSpace,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { surfaceAtSpace } from "./surfaceAtSpace";
import { surfaceHeightAtSpace } from "./surfaceHeightAtSpace";
import { AutoMovieEngineSpace } from "../AutoMovieEngineSpace";

/*
 * Project supplied footprint points onto the topmost authored support surface.
 */
export function supportContactsForSpace(
  space: IAutoMovieSpace,
  footprint: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  const contacts: IAutoMovieVector3[] = [];
  const prepared: IAutoMoviePreparedSpace = AutoMovieEngineSpace.prepareSpace(space);
  for (const point of footprint) {
    const surface: IAutoMovieSurface | null = surfaceAtSpace(
      space,
      point.x,
      point.z,
      prepared,
    );
    if (surface === null) continue;
    contacts.push({
      x: point.x,
      y: surfaceHeightAtSpace(surface, point.x, point.z),
      z: point.z,
    });
  }
  return contacts;
}
