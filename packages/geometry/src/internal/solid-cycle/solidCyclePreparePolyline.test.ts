import assert from "node:assert/strict";
import { test } from "vitest";

import { solidCyclePreparePolyline } from "./solidCyclePreparePolyline";

test("a winding phase shares its crossing but tests each station independently", (): void => {
  let reads: number = 0;
  const chart: [number, number][] = [[2, 0], [4, 2], [2, 4]];
  Object.defineProperty(chart[0]!, 1, {
    get(): number { ++reads; return 0; },
  });
  for (const kind of ["start", "end"] as const) {
    const side: (u: number, v: number) => boolean =
      solidCyclePreparePolyline({ kind, chart }, 6);
    assert.equal(side(3, 1), true);
    reads = 0;
    assert.equal(side(2, 1), kind === "end");
    assert.equal(side(4, 1), kind === "start");
    assert.equal(reads, 0);
    assert.equal(side(2, 0), true);
  }
});
