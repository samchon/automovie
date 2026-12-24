import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackSpan } from "./ITrackSpan";

/** The same track with the second frame after half a turn about its own `+X`, as surfaces that face each other are compared. */
export function flipTrack(track: ITrack): ITrack {
  const end = (one: ITrackEnd): ITrackEnd => {
    const flip = (values: Float64Array): Float64Array => values.map(
      (value, index) => (index < 3 ? value : -value),
    );
    return { ...one, axes: flip(one.axes), axesRate: flip(one.axesRate) };
  };
  return {
    cuts: track.cuts,
    read: (second, side) => {
      const one: ITrackEnd | IMeasureOpen = track.read(second, side);
      return "type" in one ? one : end(one);
    },
    span: (start, to) => {
      const one: ITrackSpan | IMeasureOpen = track.span(start, to);
      if ("type" in one) return one;
      const axes = one.axes.map((axis, index) => (index < 3
        ? axis
        : axis.map((value) => -value)));
      return { ...one, begin: end(one.begin), end: end(one.end), axes };
    },
  };
}
