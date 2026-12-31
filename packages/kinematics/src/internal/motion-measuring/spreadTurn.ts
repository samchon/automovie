import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { IFrameSpread } from "./IFrameSpread";
import type { IMovingFrame } from "./IMovingFrame";
import type { ISpin } from "./ISpin";
import type { ISpinSpread } from "./ISpinSpread";
import { SPREAD_ROUNDING } from "./SPREAD_ROUNDING";
import { spreadProduct } from "./spreadProduct";
import { spreadTimes } from "./spreadTimes";

/**
 * Bound the frame that `turnMoving` gives over a span, from the bounds of the frame and of the turn.
 *
 * The angles of two turns one behind the other add up at most.
 *
 * @param frame The frame before the turn, in the middle of the span.
 * @param spread How far that frame can be from there.
 * @param spin The turn in the axes of the frame.
 * @param change How far the turn can be from there.
 */
export function spreadTurn(
  frame: IMovingFrame,
  spread: IFrameSpread,
  spin: ISpin,
  change: ISpinSpread,
): IFrameSpread {
  const { length } = AutoMovieGeometryVector3;
  if (
    spread.angle === 0 && spread.turning === 0 && spread.turningRate === 0 &&
    change.angle === 0 && change.turning === 0 && change.turningRate === 0
  )
    return spread;
  const turn: number = length(frame.turning);
  const own: number = length(spin.turning);
  const gain: number = length(spin.turningRate);
  const ownOff: number = change.turning + spreadTimes(spread.angle, own);
  return {
    ...spread,
    angle: spread.angle + change.angle + SPREAD_ROUNDING,
    turning: spread.turning + ownOff + SPREAD_ROUNDING * (turn + own),
    turningRate: spread.turningRate + spreadProduct(turn, spread.turning, own, ownOff) +
      change.turningRate + spreadTimes(spread.angle, gain) +
      SPREAD_ROUNDING * (length(frame.turningRate) + turn * own + gain),
  };
}
