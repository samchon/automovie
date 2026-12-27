import assert from "node:assert/strict";

import type { assertArchetypeDetail } from "./assertArchetypeDetail";
import { assertNear } from "./assertNear";

/** Compare the six limits of a changed surface in the model frame with the intended dimensions in metres. */
export function assertDrawnBounds(
  detail: ReturnType<typeof assertArchetypeDetail>,
  part: string,
  low: readonly [number, number, number],
  high: readonly [number, number, number],
): void {
  assert.ok(detail.drawn.has(part), part);
  const { detailed } = detail.extent(part);
  for (const [i, expected] of [...low, ...high].entries())
    assertNear(detailed[i]!, expected, `${part} ${i < 3 ? "min" : "max"} ${"xyz"[i % 3]}`);
}
