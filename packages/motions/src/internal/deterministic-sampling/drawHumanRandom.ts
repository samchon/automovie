import { HUMAN_RANDOM_TWO24 } from "./HUMAN_RANDOM_TWO24";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";

/**
 * The engine's next word (`subtract_with_carry_engine::operator()`), its long
 * lag `r` 24 and short lag `s` 10.
 */
export function drawHumanRandom(
  state: IHumanRandomSeedsState,
): IHumanRandomDrawn {
  const r: number = 24;
  const s: number = 10;
  const x: readonly number[] = state.words;
  const xs: number = x[(state.index + (r - s)) % r]!;
  const xr: number = x[state.index]!;
  const carry: number =
    state.carry === 0 ? (xs < xr ? 1 : 0) : xs !== 0 ? (xs <= xr ? 1 : 0) : 1;
  const value: number = (((xs -
    xr -
    state.carry) %
    HUMAN_RANDOM_TWO24) +
    HUMAN_RANDOM_TWO24) %
    HUMAN_RANDOM_TWO24;
  return {
    value,
    state: {
      ...state,
      words: x.map((word: number, i: number): number =>
        i === state.index ? value : word,
      ),
      carry,
      index: (state.index + 1) % r,
    },
  };
}
