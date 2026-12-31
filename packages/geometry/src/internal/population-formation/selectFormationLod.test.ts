import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";

import { selectFormationLod } from "./selectFormationLod";

type Level = Pick<IAutoMovieCompiledFormationLod, "tier" | "minimumPixels" | "deadband">;

describe("selectFormationLod", () => {
  // Any number of levels, with names of the author's own.
  const lod: Level[] = [
    { tier: "face", minimumPixels: 400, deadband: 0 },
    { tier: "body", minimumPixels: 100, deadband: 0.1 },
    { tier: "card", minimumPixels: 10, deadband: 0.2 },
    { tier: "dot", minimumPixels: 0, deadband: 0 },
  ];
  const pick = (projectedPixels: number, previous: string | null = null): string =>
    selectFormationLod({ lod, projectedPixels, previous }).lod.tier;

  test("picks the first level whose size the member reaches", () => {
    assert.deepEqual([500, 400, 399, 100, 99, 10, 9, 0].map((pixels) => pick(pixels)),
      ["face", "face", "body", "body", "card", "card", "dot", "dot"]);
  });

  test("keeps the previous level inside the deadband of the boundary between the two", () => {
    // The body begins at 100 pixels with a tenth on either side.
    assert.deepEqual([pick(91, "body"), pick(89, "body")], ["body", "card"]);
    assert.deepEqual([pick(109, "card"), pick(111, "card")], ["card", "body"]);
    // The face has no deadband.
    assert.deepEqual([pick(399, "face"), pick(400, "body")], ["body", "face"]);
  });

  test("ignores a previous level that the list does not hold and refuses an empty list", () => {
    assert.equal(pick(95, "gone"), "card");
    assert.throws(() => selectFormationLod({ lod: [], projectedPixels: 24, previous: null }), /at least one level/u);
  });

  test("halves a long list and finds the level that a walk from its front finds", () => {
    for (const count of [8, 16, 32]) {
      let reads: number = 0;
      const levels = Array.from({ length: count }, (_, i): Level => ({
        tier: `tier-${i}`,
        deadband: 0,
        get minimumPixels(): number {
          ++reads;
          return 10 * (count - i);
        },
      }));
      let longest: number = 0;
      for (let pixels: number = 0; pixels <= 10 * count + 10; pixels += 5) {
        reads = 0;
        const walked: Level = levels.find(({ minimumPixels }) => pixels >= minimumPixels) ?? levels[count - 1]!;
        longest = Math.max(longest, reads);
        reads = 0;
        assert.equal(selectFormationLod({ lod: levels, projectedPixels: pixels, previous: null }).lod, walked);
        assert.ok(reads <= Math.log2(count), `${reads} thresholds of ${count}`);
      }
      assert.equal(longest, count);
    }
  });

  test("Skip impossible population tier lookups on a missing first result", () => {
    for (const count of [1, 2, 8, 16]) {
      let tierReads: number = 0;
      let thresholdReads: number = 0;
      const levels: Level[] = Array.from({ length: count }, (_, i) => {
        const tier: string = `tier-${i}`;
        const minimumPixels: number = i === count - 1 ? 0 : (count - 1 - i) * 50;
        const deadband: number = i === count - 1 ? 0 : 0.1;
        return {
          get tier(): string {
            ++tierReads;
            return tier;
          },
          get minimumPixels(): number {
            ++thresholdReads;
            return minimumPixels;
          },
          deadband,
        };
      });
      const first = selectFormationLod({ lod: levels, projectedPixels: 75, previous: null });
      assert.equal(tierReads, 0, `L=${count} read tier ${tierReads} times on null previous`);
      if (count === 1) {
        assert.equal(thresholdReads, 0, "L=1 read minimumPixels on single-level fast path");
      }
      assert.equal(first.lod, levels[count === 1 ? 0 : count - 2]!);

      // Unknown non-null previous still resolves without falsely retaining an invalid tier.
      tierReads = 0;
      const unknown = selectFormationLod({ lod: levels, projectedPixels: 75, previous: "absent" });
      assert.equal(unknown.lod, levels[count === 1 ? 0 : count - 2]!);
      if (count > 1) assert.equal(tierReads, count);

      // Known previous preserves deadband on both edges.
      if (count >= 2) {
        const boundary = levels[count - 2]!;
        const coarseningHold = selectFormationLod({
          lod: levels,
          projectedPixels: 47,
          previous: `tier-${count - 2}`,
        });
        assert.equal(coarseningHold.lod, boundary);
        const coarseningDrop = selectFormationLod({
          lod: levels,
          projectedPixels: 44,
          previous: `tier-${count - 2}`,
        });
        assert.equal(coarseningDrop.lod, levels[count - 1]!);
      }
    }
  });
});
