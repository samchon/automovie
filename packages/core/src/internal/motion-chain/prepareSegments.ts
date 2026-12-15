import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { ILink } from "./ILink";
import type { ISegment } from "./ISegment";

/**
 * Prepare the readings of a chain and its point that every solver shares.
 */
export function prepareSegments(
  links: readonly ILink[],
  point: IAutoMovieVector3,
): ISegment[] {
  const end: IAutoMovieVector3 = AutoMovieCoreVector3.copy(point);
  return links.map((_, i): ISegment => {
    const local: IAutoMovieVector3 = links[i + 1]?.rest.position ?? end;
    return {
      local,
      length: AutoMovieCoreVector3.length(local),
      offset: (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
        AutoMovieCoreQuaternion.rotateVector(rotation, local),
    };
  });
}
