import type { IMeasureOpen } from "./IMeasureOpen";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";

/** The same track with the second frame after half a turn about its own `+X`, as surfaces that face each other are compared. */
export function flipTrack(track: ITrack): ITrack {
  const flip = (values: Float64Array): Float64Array => values.map(
    (value, index) => (index < 3 ? value : -value),
  );
  return {
    cuts: track.cuts,
    read: (second, side) => {
      const one: ITrackEnd | IMeasureOpen = track.read(second, side);
      return "type" in one
        ? one
        : { ...one, axes: flip(one.axes), axesRate: flip(one.axesRate) };
    },
  };
}
