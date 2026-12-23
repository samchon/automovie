import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";


/** Plane of nine `[origin, u, v]` numbers, axes kept without renormalization. */
export function unflattenSectionFrame(
  x: readonly number[],
): IAutoMovieLoftSectionFrame {
  return {
    origin: [x[0]!, x[1]!, x[2]!],
    u: [x[3]!, x[4]!, x[5]!],
    v: [x[6]!, x[7]!, x[8]!],
  };
}
