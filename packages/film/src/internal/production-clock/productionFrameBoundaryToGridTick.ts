import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameBoundaryToGridTick,
} from "@automovie/interface";

import { readClock } from "./readClock";

const STATELESS_CLOCK: IAutoMovieFilmFrameClock = readClock();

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
  const result: ReturnType<IAutoMovieFilmFrameClock["gridTick"]> =
    STATELESS_CLOCK.gridTick(props);
  if (result.success) return result.value;
  throw new Error(`${result.errors[0]!.expected}. ${result.errors[0]!.reason}`);
}
