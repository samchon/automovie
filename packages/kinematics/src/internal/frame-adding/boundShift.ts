import { AutoMovieGeometryMath } from "@automovie/geometry";

import { multiplyVariation } from "../least-work/multiplyVariation";
import { turnVariation } from "../least-work/turnVariation";
import type { RateBound } from "../mass-movement/RateBound";

/** What one addition gives a frame over a part, by the lengths of its numbers and of their first to fourth rate. */
interface IShiftRates {
  /** The frame whose axes state both. It is asked only where something moves. */
  readonly axes: () => RateBound;

  /** Metres along these axes. */
  readonly move: Float64Array;

  /** The rotation vector about these axes, degrees. */
  readonly turn: Float64Array;
}

/**
 * Bound what `shiftFrame` gives: a frame that is moved by the sum of some shifts and turned about its own origin
 * by the sum of some turns.
 *
 * Each vector is carried by its axes, and the sum of the turns is one rotation vector.
 */
export function boundShift(own: RateBound, shifts: readonly IShiftRates[]): RateBound {
  if (own === null || own === "shorter") return own;
  const place: Float64Array = own.place.slice();
  const vector: Float64Array = new Float64Array(5);
  const radian: number = AutoMovieGeometryMath.radians(1);
  let isShorter: boolean = false;
  for (const { axes, move, turn } of shifts) {
    if ([...move, ...turn].every((rate) => rate === 0)) continue;
    const around: RateBound = axes();
    if (around === null) return null;
    if (around === "shorter") {
      isShorter = true;
      continue;
    }
    const [moved, turned]: readonly [Float64Array, Float64Array] = [
      multiplyVariation(around.turn, move),
      multiplyVariation(around.turn, turn),
    ];
    for (let order: number = 0; order < place.length; ++order) {
      place[order]! += moved[order]!;
      vector[order]! += radian * turned[order]!;
    }
  }
  return isShorter ? "shorter" : { place, turn: multiplyVariation(turnVariation(vector), own.turn) };
}
