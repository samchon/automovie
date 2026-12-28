import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { layHumanHairCards } from "./layHumanHairCards";

/** Build one straight lock of `count` hairs with an optional stray outlier on the last hair. */
function makeLock(count: number, strayOffset: number): IHumanHairStrands {
  const points: number = 12;
  const positions: Float64Array = new Float64Array(3 * points * count);
  for (let m: number = 0; m < count; ++m) {
    const spread: number = m === count - 1 ? strayOffset : ((m / Math.max(1, count - 1)) - 0.5) * 0.006;
    for (let j: number = 0; j < points; ++j) {
      const at: number = 3 * (points * m + j);
      positions[at] = 0.1;
      positions[at + 1] = 1.65 - 0.15 * j / (points - 1);
      positions[at + 2] = spread;
    }
  }
  return {
    count,
    points,
    positions,
    radii: new Float32Array(points * count).fill(0.0001),
    tones: new Float32Array(count).fill(1),
    keys: Uint32Array.from({ length: count }, (_: unknown, i: number): number => i + 1),
  };
}

test("layHumanHairCards trims strays at the exact 95th percentile for locks of 20+ hairs and keeps full span below 20", (): void => {
  const centre: AutoMovieVector3Tuple = [0, 1.6, 0];

  // Below 20 hairs: no quantile trimming is applied, so an outlier widens the strip half-width.
  const smallCount: number = 19;
  const smallMembers: number[] = Array.from({ length: smallCount }, (_: unknown, i: number): number => i);
  const smallCards = layHumanHairCards(makeLock(smallCount, 0.025), [{ leader: 0, members: smallMembers }], centre, 100);
  const smallHalfMid: number = smallCards[0]!.halves[2 * 6]!;
  assert.ok(smallHalfMid > 0.014, `expected untrimmed 19-hair lock half-width > 14 mm, got ${smallHalfMid}`);

  // At 20 hairs: 95th-percentile selection trims the single 25 mm stray to the 19th-largest (~3 mm) core.
  const largeCount: number = 20;
  const largeMembers: number[] = Array.from({ length: largeCount }, (_: unknown, i: number): number => i);
  const largeCards = layHumanHairCards(makeLock(largeCount, 0.025), [{ leader: 0, members: largeMembers }], centre, 100);
  const largeHalfMid: number = largeCards[0]!.halves[2 * 6]!;
  assert.ok(largeHalfMid < 0.008, `expected trimmed 20-hair lock half-width < 8 mm, got ${largeHalfMid}`);
});
