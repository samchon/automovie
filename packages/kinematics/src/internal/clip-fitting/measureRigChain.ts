import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieVector3 } from "@automovie/interface";

import { clipPlaceAt } from "./clipPlaceAt";
import { placeRigSite } from "./placeRigSite";

/**
 * The length of an end of the rig, joint by joint from the first one behind `from` to
 * its site.
 *
 * @param frames The links as a sweep returns them, seven numbers for each.
 */
export function measureRigChain(rig: IAutoMovieResolvedRig, frames: Float64Array, end: number): number {
  const { links, site } = rig.ends[end]!;
  const places: readonly IAutoMovieVector3[] = [
    ...Array.from(links, (link) => clipPlaceAt(frames, 7 * link)),
    placeRigSite(rig, frames, site).position,
  ];
  return places.slice(1).reduce((sum, place, index) => sum + V.distance(place, places[index]!), 0);
}
