import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { aidWay } from "./aidWay";

describe("Absolute walking times", () => {
  for (const size of [8, 16]) {
    test(`read each of ${size} walking times once, including the changed final landing`, () => {
      const stops = Array.from({ length: size }, (_, i) => [i, { x: 0, y: 0, z: i }] as const);
      let reads = 0;
      let last = 0.5;
      const steps = stops.map(([i]) => ({
        side: "left" as const, waits: 0.25,
        get seconds() { ++reads; return i === size - 1 ? last : 0.5; },
      }));
      const show = () => aidWay.sets({ id: "sets", thing: "cane", walk: { steps, seconds: 1 }, stops, moves: 0.125, rest: 0.5 });
      assert.equal(reads, 0);
      for (last of [0.5, 0.75, 0.5]) {
        reads = 0;
        const group = show();
        const moments = group.statements.filter((s) => s.type === "instant").filter((s) => s.id.startsWith("leave"));
        assert.deepEqual(moments.map((m) => m.bounds?.[0]?.least), stops.map(([i]) => {
          const before = i === 0 ? 0.3 : 1.29 + (i - 1) * 0.75;
          const after = i === size - 1 ? before + 0.25 + last + 0.5 : 1.29 + i * 0.75;
          return after - before - 0.125;
        }));
        assert.equal(reads, size);
      }
    });
  }
});
