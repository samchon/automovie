import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { floodRegionPocket } from "./floodRegionPocket";

describe("floodRegionPocket", () => {
  test("visits each adjacent vertex once when the Int32 visited stamp rolls over", () => {
    // One triangle (0, 1, 2) where vertices 0 and 1 belong to region 0 and vertex 2 to region 1.
    const topology = {
      indices: new Int32Array([0, 1, 2]),
      vertexRegions: new Int32Array([0, 0, 1]),
      representatives: new Int32Array([0, 1, 2]),
      regionalCopies: new Map<number, Map<number, number>>(),
      offsets: new Int32Array([0, 1, 2, 3]),
      corners: new Int32Array([0, 1, 2]),
    };

    const run = (
      seen: Int32Array,
      generation: { stamp: number },
    ): { pocket: { vertex: number; depth: number } | null; visits: number } => {
      let visits: number = 0;
      const pocket = floodRegionPocket(
        topology,
        0,
        [0],
        (v: number): number | null => {
          ++visits;
          if (visits > 10)
            throw new Error(`Pocket flood failed to terminate after ${visits} visits.`);
          return v === 0 ? 0.25 : 0.5;
        },
        seen,
        generation,
      );
      return { pocket, visits };
    };

    // Control: generation just below Int32 max (0x7ffffffe -> 0x7fffffff).
    const controlSeen: Int32Array = new Int32Array(3);
    const controlGen: { stamp: number } = { stamp: 0x7ffffffe };
    const control = run(controlSeen, controlGen);
    assert.deepEqual(control.pocket, { vertex: 1, depth: 0.5 });
    assert.equal(control.visits, 2);

    // Guard: generation at Int32 max (0x7fffffff -> rollover). Also pre-mark vertex 0 with 1
    // to verify rollover clears stale marks instead of skipping vertex 0 at stamp 1.
    const rolloverSeen: Int32Array = new Int32Array([1, 0, 0]);
    const rolloverGen: { stamp: number } = { stamp: 0x7fffffff };
    const rolled = run(rolloverSeen, rolloverGen);
    assert.deepEqual(rolled.pocket, { vertex: 1, depth: 0.5 });
    assert.equal(rolled.visits, 2);
    assert.equal(rolloverGen.stamp, 1);
  });

  test("caches distinct inner-region neighbours per vertex across pocket floods", () => {
    // Two triangles in region 0 sharing edge (0, 1): vertex 0 has corners in both triangles
    // (0,1,2) and (0,3,1) so raw corner scans read 4 incident entries per flood while cached
    // neighbours hold 3 distinct vertices (1, 2, 3) and skip corner array scans on repeats.
    const rawCorners: Int32Array = new Int32Array([0, 3, 1, 5, 2, 4]);
    let cornerReads: number = 0;
    const watchedCorners: Int32Array = new Proxy(rawCorners, {
      get(target: Int32Array, prop: string | symbol): unknown {
        if (typeof prop === "string" && prop !== "length" && /^\d+$/.test(prop)) ++cornerReads;
        return Reflect.get(target, prop, target);
      },
    });
    const topology = {
      indices: new Int32Array([0, 1, 2, 0, 3, 1]),
      vertexRegions: new Int32Array([0, 0, 0, 0]),
      representatives: new Int32Array([0, 1, 2, 3]),
      regionalCopies: new Map<number, Map<number, number>>(),
      offsets: new Int32Array([0, 2, 4, 5, 6]),
      corners: watchedCorners,
    };
    const seen: Int32Array = new Int32Array(4);
    const generation: { stamp: number } = { stamp: 0 };
    const cache: Map<number, Map<number, Int32Array>> = new Map();
    const reach = (v: number): number | null => (v + 1) * 0.1;

    const first = floodRegionPocket(topology, 0, [0], reach, seen, generation, cache);
    assert.deepEqual(first, { vertex: 3, depth: 0.4 });
    const afterFirst: number = cornerReads;
    assert.ok(afterFirst > 0);

    const second = floodRegionPocket(topology, 0, [0], reach, seen, generation, cache);
    assert.deepEqual(second, first);
    assert.equal(cornerReads, afterFirst);
  });
});
