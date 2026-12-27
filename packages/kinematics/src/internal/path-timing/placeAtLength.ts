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
  if (!track.along) {
    const knotStart: number = track.knots[piece]!;
    const u0: number = low - knotStart;
    const u1: number = high - knotStart;
    const at: number = 4 * piece;
    const { cubics } = track;
    const c1: number = cubics[at + 1]!;
    const c2: number = cubics[at + 2]!;
    const c3: number = cubics[at + 3]!;
    const spanLength: number =
      0 + (high - low) * (c1 + c2 * (u0 + u1) + c3 * (u0 * u0 + u0 * u1 + u1 * u1));
    if (spanLength <= target) return [high, piece];
    let lo: number = u0;
    let hi: number = u1;
    let u: number = spanLength > 0
      ? u0 + ((u1 - u0) * target) / spanLength
      : (u0 + u1) / 2;
    if (u <= lo || u >= hi) u = (lo + hi) / 2;
    const stopWidth: number = (u1 - u0) * Number.EPSILON * 4;
    for (let iteration: number = 0; iteration < SCALAR_MAX_ITERATIONS; ++iteration) {
      const value: number =
        (u - u0) * (c1 + c2 * (u0 + u) + c3 * (u0 * u0 + u0 * u + u * u)) - target;
      if (value === 0) break;
      if (value < 0) lo = u;
      else hi = u;
      if (hi - lo <= stopWidth) break;
      const slope: number = c1 + u * (2 * c2 + 3 * c3 * u);
      const next: number = slope > 0 ? u - value / slope : (lo + hi) / 2;
      if (next > lo && next < hi) {
        u = next;
      } else {
        const mid: number = (lo + hi) / 2;
        if (mid === lo || mid === hi) break;
        u = mid;
      }
    }
    return [Math.min(high, Math.max(low, knotStart + u)), piece];
  }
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

/** Iteration cap for safeguarded cubic Newton inversion on scalar tracks. */
const SCALAR_MAX_ITERATIONS = 64;
