/**
 * What a search for seconds that follow from themselves found.
 *
 * - `settled`: they do, within what was asked.
 * - `stopped`: some seconds that were tried have no answer.
 * - `open`: the search ended before. `moment` missed most: it was put at `second` and came
 *   `miss` seconds later.
 */
export type SettledSeconds<T> =
  | { readonly type: "settled"; readonly answer: T }
  | { readonly type: "stopped"; readonly answer: T }
  | { readonly type: "open"; readonly answer: T; readonly moment: number; readonly second: number; readonly miss: number };
