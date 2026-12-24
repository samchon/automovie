import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackSpan } from "./ITrackSpan";
import { spanTrack } from "./spanTrack";

const STILL = {
  place: new Float64Array(4),
  axes: new Float64Array(4),
} as const;

/** One reading as a span without a length, so that one function serves an instant and a span. */
export function stillSpan(end: ITrackEnd): ITrackSpan {
  return spanTrack(end, end, 0, STILL);
}
