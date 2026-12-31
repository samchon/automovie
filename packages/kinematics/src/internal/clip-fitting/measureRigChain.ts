import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vectorAt } from "../frame-reading/vectorAt";
import { listRigChain } from "./listRigChain";
import { placeRigSite } from "./placeRigSite";

/**
 * The length of an end of the rig, joint by joint from the first one behind `from` to
 * its site.
 *
 * @param frames The links as a sweep returns them, seven numbers for each.
 */
export function measureRigChain(
  rig: IAutoMovieResolvedRig,
  frames: Float64Array,
  end: number,
): number {
  const places: readonly IAutoMovieVector3[] = [
    ...listRigChain(rig, end).map((link) => vectorAt(frames, 7 * link)),
    placeRigSite(rig, frames, rig.ends[end]!.site).position,
  ];
  return places.slice(1).reduce(
    (sum, place, index) => sum + AutoMovieGeometryVector3.distance(place, places[index]!),
    0,
  );
}
