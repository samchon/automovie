import type {
  IAutoMovieModelSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { placeModel } from "./placeModel";
import { siteSize } from "./siteSize";

/** A stated radius as a number, for which a part gives half its size along the `Z` of a frame. */
export function siteRadius(
  layout: ReturnType<typeof placeModel>,
  value: IAutoMovieModelSite.Size,
  along: IAutoMovieTransform,
): number {
  return siteSize(layout, value, "z", along) /
    (typeof value === "object" && "part" in value ? 2 : 1);
}
