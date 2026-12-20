import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { FULL_TURN } from "./FULL_TURN";
import type { IRingVertex } from "./IRingVertex";

/**
 * Rotate a ring to start at its least phase in `[0, 2π)` and unwrap it.
 *
 * The phases then increase through one period.
 */
export function ascending(
  ring: readonly number[],
  phases: readonly number[],
): IRingVertex[] {
  const reduced: number[] = phases.map(
    (phase: number): number => positiveModulo(phase, FULL_TURN),
  );
  const start: number = reduced.reduce(
    (best: number, phase: number, i: number): number =>
      phase < reduced[best]! ? i : best,
    0,
  );
  const out: IRingVertex[] = [];
  for (let k: number = 0; k < ring.length; k++) {
    const i: number = (start + k) % ring.length;
    const phase: number = reduced[i]!;
    out.push({
      index: ring[i]!,
      phase: phase < reduced[start]! ? phase + FULL_TURN : phase,
    });
  }
  return out;
}
