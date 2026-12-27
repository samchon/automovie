import assert from "node:assert/strict";
import { test } from "vitest";

import { findReads } from "../staging-reading/findReads";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { traceMotionDemand } from "./traceMotionDemand";

test("one demand crosses a shared tie once and reaches no independent or removed member", (): void => {
  for (const count of [8, 16]) {
    const { staging } = stateBodies({
      bodies: [{ rig: drawChain("arm", Array.from({ length: count + 1 }, () => ({ length: 0.1 }))) }],
      statements: [],
    });
    const reads = findReads(staging);
    const outputs = [{ body: 0, links: Int32Array.of(1), channels: new Int32Array(), from: 0, to: 1 }];
    let visits = 0;
    class Row extends Int32Array {
      public override [Symbol.iterator](): ReturnType<Int32Array[typeof Symbol.iterator]> {
        ++visits;
        return super[Symbol.iterator]();
      }
    }
    const row = new Row(Array.from({ length: count }, (_, i) => i + 1));
    const tie = { by: "coupling" as const, moves: true, reads: row, unknowns: row };
    const tied = traceMotionDemand({ staging, reads: { ...reads, ties: [tie] }, outputs });
    assert.equal(visits, 2, "one walk for incidence and one for the requested interval");
    assert.deepEqual(tied.unknowns.map(({ unknown }) => [...unknown.coordinates]), [Array.from({ length: count }, (_, i) => i)]);
    const apart = traceMotionDemand({ staging, reads, outputs });
    assert.deepEqual(apart.unknowns.map(({ unknown }) => [...unknown.coordinates]), [[0]]);
    const empty = traceMotionDemand({ staging, reads: { ...reads, ties: [tie] }, outputs: [] });
    assert.equal(visits, 2, "empty demand never visits any tie");
    assert.deepEqual(empty.unknowns, []);
  }
});
