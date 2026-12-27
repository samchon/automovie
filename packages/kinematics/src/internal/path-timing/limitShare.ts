import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ITimingCell } from "./ITimingCell";
import type { ITimingTrack } from "./ITimingTrack";
import type { PathLimitKind } from "./PathLimitKind";
import { slopeAt } from "./slopeAt";

/**
 * The share of a limit that a track reaches at one second of a cell.
 *
 * @param cubic The parameter over the seconds of the timing's piece.
 */
export function limitShare(
  track: ITimingTrack,
  { part, rises }: ITimingCell,
  by: PathLimitKind,
  cubic: Float64Array,
  second: number,
): number {
  const { cubicAcceleration, cubicRate, cubicValue }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
  const [slope, change, bend] = slopeAt(
    track,
    part,
    cubicValue(cubic, 0, second),
  );
  const rate: number = cubicRate(cubic, 0, second);
  // Where a length stands, its slope has no change, and what does not move adds nothing.
  const product = (one: number, other: number): number => (one === 0 || other === 0
    ? 0
    : one * other);
  // What stands still keeps a limit of 0.
  const over = (value: number, limit: number): number => (value === 0
    ? 0
    : value / limit);
  if (by === "speed") return over(Math.abs(slope * rate), track.speed);
  const push: number = cubicAcceleration(cubic, 0, second);
  if (by === "jerk")
    return over(
      Math.abs(product(slope, 6 * cubic[3]) + product(change, 3 * rate * push) + product(bend, rate * (rate * rate))),
      track.jerk,
    );
  const upward: number = product(slope, push) + product(change, (rate * rate));
  const forward: number = rises ? upward : -upward;
  return by === "acceleration"
    ? over(forward, track.gain)
    : over(-forward, track.braking);
}
