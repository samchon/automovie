import type { IAutoMovieViewAxis } from "@automovie/interface";

import type { V3 } from "./V3";
import { dot } from "./dot";
import { sub } from "./sub";

/*
 * The chart angle of a world point about a path's origin at a station, radians.
 */
export function angle(axis: IAutoMovieViewAxis.IAxis, station: number, p: readonly number[]): number {
  const frame = axis.at(station);
  const d: V3 = sub(p, frame.origin);
  return Math.atan2(dot(d, frame.v), dot(d, frame.u));
}
