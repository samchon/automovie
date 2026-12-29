import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { missesOf } from "../finding-placing/missesOf";

/**
 * What the ties of a body remember where its coordinates have some values.
 *
 * Advances each declared backlash/deadband/latch hysteresis tie state deterministically against
 * the current coordinate values and per-coordinate tolerances.
 *
 * @param before What they remembered before, or `null` where the body begins.
 * @reference [M. Brokate and J. Sprekels, Hysteresis and Phase Transitions (Springer, 1996), Ch. 2.2]: discrete play/backlash operator with deadband memory.
 */
export function carryBodyTies(
  { rig }: Pick<IAutoMovieResolvedBody, "rig">,
  before: readonly ITieState[] | null,
  values: ArrayLike<number>,
  tolerance: IAutoMovieTolerance,
  misses = missesOf(rig, tolerance),
): readonly ITieState[] {
  return AutoMovieGeometryRigRoomOperations.carryTies(
    rig,
    before,
    values,
    misses,
  );
}

type ITieState = AutoMovieGeometryRigRoomOperations.ITieState;
