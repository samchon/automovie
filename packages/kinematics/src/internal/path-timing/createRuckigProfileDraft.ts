import type { IRuckigProfileDraft } from "./IRuckigProfileDraft";

/** Allocate a stack-local Ruckig 7-phase working buffer initialized at the boundary state. */
export function createRuckigProfileDraft(
  p0: number,
  v0: number,
  a0: number,
  pf: number,
  vf: number,
  af: number,
): IRuckigProfileDraft {
  return {
    t: [0, 0, 0, 0, 0, 0, 0],
    tSum: [0, 0, 0, 0, 0, 0, 0],
    j: [0, 0, 0, 0, 0, 0, 0],
    a: [a0, 0, 0, 0, 0, 0, 0, 0],
    v: [v0, 0, 0, 0, 0, 0, 0, 0],
    p: [p0, 0, 0, 0, 0, 0, 0, 0],
    pf,
    vf,
    af,
    direction: "up",
  };
}
