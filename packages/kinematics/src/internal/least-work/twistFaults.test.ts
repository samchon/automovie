import assert from "node:assert/strict";
import { test } from "vitest";

import { twistBorders } from "../staging-reporting/twistBorders";
import { twistPlane } from "../staging-reporting/twistPlane";
import { twistFaults } from "./twistFaults";

test("both twist limits read the report's diagonal and share one set of swing borders", () => {
  let reads = 0;
  const samples = ([0.1, 0.2] as const).flatMap((y) => [0.1, 0.2].map((x) => ({
    get x() { ++reads; return x; },
    y,
    range: { least: -60, most: x === y ? 10 : 40 },
  })));
  const at = (0.1 + 0.2) / 2;
  twistBorders(samples);
  const build = reads;
  assert.ok(build > 0);
  reads = 0;
  const compare = twistFaults(samples);
  assert.equal(reads, 0);
  let expected = build;
  const curve = (value: number) => Float64Array.of(value, 0, 0, 0);
  for (const twist of [25, 45, -65, 25]) {
    const stretch = { start: 1, seconds: 1, curves: [curve(at), curve(at), curve(twist)] };
    for (const side of ["least", "most"] as const) {
      const before = reads;
      const { base, slopes } = twistPlane(samples, side, at, at);
      const limit = base + slopes[0]! * at + slopes[1]! * at;
      assert.ok(Math.abs(limit - (side === "most" ? 40 : -60)) < 1e-12);
      expected += reads - before;
      reads = before;
      const faults = compare(stretch, side, {
        least: side === "least" ? 0 : -Infinity, most: side === "most" ? 0 : Infinity,
        tolerance: 0.1, scale: 0.1, unit: "deg",
      });
      assert.equal(reads, expected);
      const miss = side === "most" ? Math.max(0, twist - 40) : Math.min(0, twist + 60);
      assert.equal(faults.length, miss === 0 ? 0 : 1);
      if (miss !== 0) {
        assert.ok(Math.abs(faults[0]!.remains.value - miss) < 1e-12);
        assert.deepEqual(faults[0]!.interval, { start: 1, end: 2 });
      }
    }
  }
});
