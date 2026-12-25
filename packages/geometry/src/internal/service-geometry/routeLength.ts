import type {
  IAutoMovieServiceSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** Sum the lengths of consecutive three-dimensional service spans. */
export function routeLength(segment: IAutoMovieServiceSegment): number {
  let total: number = 0;
  for (let index: number = 0; index + 1 < segment.route.length; ++index) {
    const one: IAutoMovieVector3 = segment.route[index]!;
    const next: IAutoMovieVector3 = segment.route[index + 1]!;
    total += hypotBinary64(next.x - one.x, next.y - one.y, next.z - one.z);
  }
  return total;
}
