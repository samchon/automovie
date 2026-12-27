import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILengthTable } from "./ILengthTable";
import type { ITimingTrack } from "./ITimingTrack";
import { firstSlope } from "./firstSlope";
import { trackPiece } from "./trackPiece";
import { wayLength } from "./wayLength";

/** The parameter at which a way has a length, with its piece. */
export function placeAtLength(
  track: ITimingTrack,
  { places, lengths, pieces }: ILengthTable,
  length: number,
): readonly [place: number, piece: number] {
  const last: number = lengths.length - 1;
  if (length <= 0) return [places[0], pieces[0]];
  if (length >= lengths[last]) return [places[last], pieces[last - 1]];
  const part: number = trackPiece(lengths, length);
  const piece: number = pieces[part]!;
  const [low, high]: readonly [number, number] = [places[part]!, places[part + 1]!];
  // An integral from the beginning of a part to itself is zero.
  if (length <= lengths[part]!) return [low, piece];
  const target: number = length - lengths[part]!;
  const highResidual: number = wayLength(track, piece, low, high) - target;
  if (highResidual <= 0) return [high, piece];
  let lastPlace: number = high;
  let lastResidual: number = highResidual;
  const missing = (place: number): number => {
    if (Object.is(place, low)) return -target;
    if (Object.is(place, high)) return highResidual;
    if (Object.is(place, lastPlace)) return lastResidual;
    lastPlace = place;
    lastResidual = wayLength(track, piece, low, place) - target;
    return lastResidual;
  };
  const near: number = AutoMovieGeometryMath.bracketedRoot(
    missing,
    low,
    high,
    (high - low) * PLACE_TOLERANCE,
  );
  const slope: number = firstSlope(track, piece, near);
  // One step along the slope takes what is left, up to rounding.
  const place: number = slope > 0 ? near - missing(near) / slope : near;
  return [Math.min(high, Math.max(low, place)), piece];
}

/** Width to which a parameter is found before the last step, a share of its part. */
const PLACE_TOLERANCE = 1e-8;
