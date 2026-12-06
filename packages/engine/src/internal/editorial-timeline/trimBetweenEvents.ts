import type { IAutoMovieTrim } from "@automovie/interface";
import { adjacentFloat64 } from "../binary64/binary64Operations";


/*
 * Lower ordered, admitted event times without reconstructing an end beyond
 * the source event.
 */
export function trimBetweenEvents(start: number, end: number): IAutoMovieTrim {
  let duration: number = end - start;
  // The rounded difference overshoots. Its binary64 predecessor is the
  // largest smaller duration and brings the reconstructed end in bounds.
  if (start + duration > end)
    duration = adjacentFloat64(duration, false);
  return { start, duration };
}
