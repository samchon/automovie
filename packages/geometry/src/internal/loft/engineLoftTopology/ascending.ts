import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { FULL_TURN } from "./FULL_TURN";
import type { IRingVertex } from "./IRingVertex";

/** Walk a nonempty ring from the first minimum through its closing vertex. */
export function ascending(
  ring: readonly number[],
  phases: readonly number[],
): IRingVertex & { advance(): void } {
  const reduced = new Float64Array(ring.length);
  let start = 0;
  for (let i = 0; i < ring.length; ++i) {
    reduced[i] = positiveModulo(phases[i]!, FULL_TURN);
    if (reduced[i]! < reduced[start]!) start = i;
  }
  let current = start;
  return {
    index: ring[start]!,
    phase: reduced[start]!,
    advance() {
      if (++current === ring.length) current = 0;
      this.index = ring[current]!;
      this.phase = reduced[current]! + (current === start ? FULL_TURN : 0);
    },
  };
}
