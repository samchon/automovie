import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { ILink } from "./ILink";
import type { IReacher } from "./IReacher";
import type { ISegment } from "./ISegment";
import { NONE } from "./NONE";

/**
 * The degrees between each link's segment and the next link's segment with the
 * next link at rest, the bend the rig itself builds in; zero for the last link
 * and wherever a segment has no length.
 */
export function restBends(reacher: IReacher): number[] {
  const { links, segments }: IReacher = reacher;
  const n: number = links.length;
  return links.map((_: ILink, i: number): number => {
    if (i + 1 >= n) return 0;
    const own: ISegment = segments[i]!;
    const next: ISegment = segments[i + 1]!;
    if (own.length <= NONE || next.length <= NONE) return 0;
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      own.local,
      1 / own.length,
    );
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      next.offset(links[i + 1]!.rest.rotation),
      1 / next.length,
    );
    return (
      (Math.atan2(
        AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(a, b)),
        AutoMovieEngineVector3.dot(a, b),
      ) *
        180) /
      Math.PI
    );
  });
}
