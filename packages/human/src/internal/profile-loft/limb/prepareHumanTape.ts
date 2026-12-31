import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";

/** One fit owns the hull rows for its successive tape readings. */
export function prepareHumanTape() {
  const n: number = HUMAN_TAPE_DIRECTIONS.length;
  // A polar hull begins at n and can grow by one entry at either end
  // per input. Its source indices range from 0 through 359.
  return {
    XS: new Float64Array(n),
    YS: new Float64Array(n),
    DEQUE_X: new Float64Array(2 * n + 2),
    DEQUE_Y: new Float64Array(2 * n + 2),
    DEQUE_D: new Uint16Array(2 * n + 2),
  };
}
