import type { IPoseState } from "./IPoseState";

/**
 * Turn an attitude at `values[3]` into its difference from the attitude below it, number
 * by number.
 *
 * The attitude first takes the sign that is nearer to the one below and its length. A
 * curve of an attitude leaves the unit sphere a little between its knots. With that
 * length the difference of two equal attitudes is 0 to the last bit, and the sum of base
 * and difference points exactly to the attitude that was asked for.
 *
 * @param below The four numbers of the base from 3 on, with their rates.
 */
export function subtractAttitude(state: IPoseState, below: IPoseState): void {
  let square: number = 0;
  let growth: number = 0;
  let nearness: number = 0;
  for (let c: number = 3; c < 7; ++c) {
    square += below.values[c]! * below.values[c]!;
    growth += below.values[c]! * below.rates[c]!;
    nearness += below.values[c]! * state.values[c]!;
  }
  const sign: number = nearness < 0 ? -1 : 1;
  // When the base curve dipped far off the unit sphere, scaling to its length amplifies
  // rates and keeps the sum off S^3; pull the sum back to unit length instead.
  if (square < 0.25) {
    for (let c: number = 3; c < 7; ++c) {
      state.values[c] = sign * state.values[c]! - below.values[c]!;
      state.rates[c] = sign * state.rates[c]! - below.rates[c]!;
    }
    return;
  }
  const length: number = Math.sqrt(square) * sign;
  const change: number = growth / length;
  for (let c: number = 3; c < 7; ++c) {
    const value: number = state.values[c]!;
    state.values[c] = length * value - below.values[c]!;
    state.rates[c] =
      change * value + length * state.rates[c]! - below.rates[c]!;
  }
}
