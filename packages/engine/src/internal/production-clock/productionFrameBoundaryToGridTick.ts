import type {
  IAutoMovieProductionFrameBoundaryToGridTick,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { canonicalProductionFrameRate } from "./canonicalProductionFrameRate";
import { roundProductionGridTick } from "./roundProductionGridTick";

/**
 * Map a film-frame boundary to an integer clock tick.
 *
 * Round once from the exact ratio. Half ticks round up with `nearest`. A
 * negative frame, a nonpositive clock and ticks beyond
 * `Number.MAX_SAFE_INTEGER` throw.
 */
export function productionFrameBoundaryToGridTick(
  props: IAutoMovieProductionFrameBoundaryToGridTick.IProps,
): number {
  if (props.frame < 0)
    throw new Error(
      `Production frame boundary ${props.frame} must be a nonnegative safe integer.`,
    );
  if (props.ticksPerSecond <= 0)
    throw new Error(
      `Destination clock ${props.ticksPerSecond} must be a positive safe integer.`,
    );
  const rate: IAutoMovieProductionFrameRate = canonicalProductionFrameRate(
    props.frameRate,
  );
  const numerator: bigint =
    BigInt(props.frame) *
    BigInt(rate.denominator) *
    BigInt(props.ticksPerSecond);
  const denominator: bigint = BigInt(rate.numerator);
  const tick: bigint =
    props.rounding === "floor"
      ? numerator / denominator
      : props.rounding === "ceiling"
        ? (numerator + denominator - 1n) / denominator
        : roundProductionGridTick(numerator, denominator);
  if (tick > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error(
      `Production frame boundary ${props.frame} exceeds the safe ${props.ticksPerSecond}-tick destination clock.`,
    );
  return Number(tick);
}
