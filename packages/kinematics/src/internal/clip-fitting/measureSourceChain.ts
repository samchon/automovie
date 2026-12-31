import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipSpot } from "./IClipSpot";
import { placeClipSpot } from "./placeClipSpot";

/**
 * The length of a chain of the recording, joint by joint from the first one behind its
 * carrier to a point.
 *
 * @returns The length in metres and the number of the link of that first joint.
 */
export function measureSourceChain(
  links: readonly IClipLink[],
  compared: Pick<IClipFrame, "places" | "turns" | "mirrors">,
  carrier: number,
  tip: IClipSpot,
): { readonly length: number; readonly first: number } {
  let place: IAutoMovieVector3 = placeClipSpot(compared, tip).position;
  let first: number = tip.link;
  let length: number = 0;
  for (let link: number = tip.link; link >= 0; link = links[link]!.parent) {
    if (link === carrier && link !== tip.link) break;
    const joint: IAutoMovieVector3 = vectorAt(compared.places, 3 * link);
    length += AutoMovieGeometryVector3.distance(joint, place);
    place = joint;
    first = link;
    if (link === carrier) break;
  }
  return { length, first };
}
