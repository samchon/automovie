import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IBodyPlacing } from "./IBodyPlacing";
import { preparePhasePlacing } from "./preparePhasePlacing";

/**
 * Prepare the places of bodies at one second of an interval, each found once.
 *
 * A body that another one holds is placed after its holder. A root hangs only on a link, so one
 * that a frame of a rule holds has its curves in the world. At the end of the interval
 * the curves are read from the left.
 *
 * @param speeds Whether the velocities of all links are asked too.
 */
export function prepareBodyPlacing(
  producer: string,
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  second: number,
  speeds: boolean = false,
): IBodyPlacing {
  // A single interval chooses its pieces at the middle, even when the
  // requested instant is on a cut. Its final second belongs to the left.
  return preparePhasePlacing(producer, staging, pieces, speeds, undefined, undefined, interval)(
    interval, second, speeds, second < interval.end ? "right" : "left",
  );
}
