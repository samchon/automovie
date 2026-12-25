import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";

/** Part of the width of an unknown within which it stands at its bound. */
const AT_LIMIT: number = 1e-6;

/**
 * Compute which unknowns stand at their lower or upper box bounds directly from `box` and `widths`,
 * without assembling or factoring the active-set load system.
 */
export function boundFlags(
  freedoms: readonly IPoseProblem.IFreedom[],
  box: Pick<IPoseBox, "least" | "most">,
): { readonly atLeast: Uint8Array; readonly atMost: Uint8Array } {
  const count: number = freedoms.length;
  const atLeast: Uint8Array = new Uint8Array(count);
  const atMost: Uint8Array = new Uint8Array(count);
  for (let unknown: number = 0; unknown < count; ++unknown) {
    const limit: number = AT_LIMIT * freedoms[unknown]!.width;
    if (Math.abs(box.least[unknown]!) <= limit) atLeast[unknown] = 1;
    if (Math.abs(box.most[unknown]!) <= limit) atMost[unknown] = 1;
  }
  return { atLeast, atMost };
}
