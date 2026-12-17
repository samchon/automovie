import type { IAutoMovieMotionMovementRecurring } from "@automovie/interface";

/**
 * How standing, stepping and shifting weight follow one another in 19 stabled
 * Thoroughbreds, read on the left forelimb (Anderson, "Use of behavioural signs
 * for risk-based prevention of catastrophic breakdown in racehorses", thesis,
 * University of Melbourne, table 2:7).
 *
 * The table's pawing has no entry here: no other state leads to it at the
 * table's two decimals. The shares are printed rounded and need not sum to 1.
 */
export const EQUINE_STANDING_CHAIN: readonly (Omit<
  IAutoMovieMotionMovementRecurring.IState,
  "forms" | "id"
> & { readonly id: "stand" | "step" | "shift" })[] = [
  { id: "stand", stays: 0.98, next: { step: 0.68, shift: 0.31 } },
  { id: "step", stays: 0.61, next: { stand: 0.9, shift: 0.1 } },
  { id: "shift", stays: 0.42, next: { stand: 0.81, step: 0.18 } },
];
