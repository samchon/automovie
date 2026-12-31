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
  lengthTolerance?: number,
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
  const residualTolerance: number =
    lengthTolerance !== undefined && lengthTolerance > 0
      ? 0.5 * lengthTolerance
      : 0;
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
    if (c3 === 0 && c2 === 0)
      return [
        Math.min(high, Math.max(low, c1 > 0 ? low + target / c1 : low)),
        piece,
      ];
    if (c3 === 0) {
      const startSlope: number = c1 + 2 * c2 * u0;
      const disc: number = startSlope * startSlope + 4 * c2 * target;
      if (startSlope >= 0 && disc >= 0) {
        const shift: number = (2 * target) / (startSlope + Math.sqrt(disc));
        return [Math.min(high, Math.max(low, low + shift)), piece];
      }
    }
    let lo: number = u0;
    let hi: number = u1;
    let u: number = spanLength > 0
      ? u0 + ((u1 - u0) * target) / spanLength
      : (u0 + u1) / 2;
    if (u <= lo || u >= hi) u = (lo + hi) / 2;
    const stopWidth: number = (u1 - u0) * Number.EPSILON * 4;
    // Past the cap of Newton steps only halving is left, so no open bracket is answered.
    for (let iteration: number = 0; ; ++iteration) {
      const value: number =
        (u - u0) * (c1 + c2 * (u0 + u) + c3 * (u0 * u0 + u0 * u + u * u)) - target;
      if (value === 0 || (residualTolerance > 0 && Math.abs(value) <= residualTolerance))
        break;
      if (value < 0) lo = u;
      else hi = u;
      if (hi - lo <= stopWidth) break;
      const slope: number = iteration < SCALAR_MAX_ITERATIONS ? c1 + u * (2 * c2 + 3 * c3 * u) : 0;
      if (slope > 0) {
        const step: number = value / slope;
        const next: number = u - step;
        if (Math.abs(step) <= stopWidth) {
          if (next >= lo && next <= hi) u = next;
          break;
        }
        if (next > lo && next < hi) {
          u = next;
          continue;
        }
      }
      const mid: number = (lo + hi) / 2;
      if (mid === lo || mid === hi) break;
      u = mid;
    }
    return [Math.min(high, Math.max(low, knotStart + u)), piece];
  }
  const partLength: number = lengths[part + 1]! - lengths[part]!;
  if (partLength <= target) return [high, piece];
  let lo: number = low;
  let hi: number = high;
  let place: number = low + ((high - low) * target) / partLength;
  if (place <= lo || place >= hi) place = (lo + hi) / 2;
  const stopWidth: number = (high - low) * PLACE_TOLERANCE;
  for (let iteration: number = 0; ; ++iteration) {
    const residual: number = wayLength(track, piece, low, place) - target;
    if (residual === 0 || (residualTolerance > 0 && Math.abs(residual) <= residualTolerance))
      return [Math.min(high, Math.max(low, place)), piece];
    if (residual < 0) lo = place;
    else hi = place;
    const slope: number = iteration < CURVED_MAX_ITERATIONS ? firstSlope(track, piece, place) : 0;
    if (slope > 0) {
      const step: number = residual / slope;
      const next: number = place - step;
      if (Math.abs(step) <= stopWidth || hi - lo <= stopWidth)
        return [Math.min(high, Math.max(low, next)), piece];
      if (next > lo && next < hi) {
        place = next;
        continue;
      }
    } else if (hi - lo <= stopWidth) {
      break;
    }
    const mid: number = (lo + hi) / 2;
    if (mid === lo || mid === hi) break;
    place = mid;
  }
  return [Math.min(high, Math.max(low, place)), piece];
}

/** Width to which a parameter is found before the final Newton step, a share of its part. */
const PLACE_TOLERANCE = 1e-8;

/** Newton steps of the cubic inversion on scalar tracks before only halving is left. */
const SCALAR_MAX_ITERATIONS = 32;

/** Newton steps of the inversion on curved tracks before only halving is left. */
const CURVED_MAX_ITERATIONS = 48;
