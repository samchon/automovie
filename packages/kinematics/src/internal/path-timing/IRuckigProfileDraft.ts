/** Mutable working buffer for Ruckig Step 1/Step 2 candidate verification (`pantor/ruckig@14c9814ff0` `include/ruckig/profile.hpp:30-55`, MIT). */
export interface IRuckigProfileDraft {
  readonly t: [number, number, number, number, number, number, number];
  readonly tSum: [number, number, number, number, number, number, number];
  readonly j: [number, number, number, number, number, number, number];
  readonly a: [number, number, number, number, number, number, number, number];
  readonly v: [number, number, number, number, number, number, number, number];
  readonly p: [number, number, number, number, number, number, number, number];
  pf: number;
  vf: number;
  af: number;
  direction: "up" | "down";
}
