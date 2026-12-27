import type { IPoseState } from "./IPoseState";

/**
 * Turn an attitude at `values[3]` into its difference from the attitude below it, number
 * by number.
 *
 * The attitude takes the length of the one below. At the start of a piece it faces
 * the base, and at the end its rotation relative to the base faces that at the start. A
 * curve of an attitude leaves the unit sphere a little between its knots. With that
 * length the difference of two equal attitudes is 0 to the last bit, and the sum of base
 * and difference points exactly to the attitude that was asked for.
 *
 * @param below The four numbers of the base from 3 on, with their rates.
 * @param previous Relative rotation at the start of this piece, up to scale.
 * @returns The signed relative rotation, up to scale.
 */
export function subtractAttitude(
  state: IPoseState, below: IPoseState, previous?: Float64Array,
): Float64Array {
  let square: number = 0;
  let growth: number = 0;
  let nearness: number = 0;
  for (let c: number = 3; c < 7; ++c) {
    square += below.values[c]! * below.values[c]!;
    growth += below.values[c]! * below.rates[c]!;
    nearness += below.values[c]! * state.values[c]!;
  }
  // conjugate(base) times solved. The positive scale of the base
  // cancels in the sign test. A turn authored in the base stays there.
  const a = below.values;
  const b = state.values;
  const relative = Float64Array.of(
    a[6]! * b[3]! - a[3]! * b[6]! - a[4]! * b[5]! + a[5]! * b[4]!,
    a[6]! * b[4]! - a[4]! * b[6]! - a[5]! * b[3]! + a[3]! * b[5]!,
    a[6]! * b[5]! - a[5]! * b[6]! - a[3]! * b[4]! + a[4]! * b[3]!,
    nearness,
  );
  if (previous) {
    let dot = 0;
    for (let axis = 0; axis < 4; ++axis)
      dot += previous[axis]! * relative[axis]!;
    if (dot !== 0) nearness = dot;
  }
  const sign: number = nearness < 0 ? -1 : 1;
  if (sign < 0)
    for (let axis = 0; axis < 4; ++axis) relative[axis] = -relative[axis]!;
  // When the base curve dipped far off the unit sphere, scaling to its length amplifies
  // rates and keeps the sum off S^3; pull the sum back to unit length instead.
  if (square < 0.25) {
    for (let c: number = 3; c < 7; ++c) {
      state.values[c] = sign * state.values[c]! - below.values[c]!;
      state.rates[c] = sign * state.rates[c]! - below.rates[c]!;
    }
    return relative;
  }
  const length: number = Math.sqrt(square) * sign;
  const change: number = growth / length;
  for (let c: number = 3; c < 7; ++c) {
    const value: number = state.values[c]!;
    state.values[c] = length * value - below.values[c]!;
    state.rates[c] =
      change * value + length * state.rates[c]! - below.rates[c]!;
  }
  return relative;
}
