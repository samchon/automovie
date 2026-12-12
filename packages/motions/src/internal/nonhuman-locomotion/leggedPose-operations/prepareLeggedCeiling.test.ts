import { nclose } from "@automovie/config";
import { AutoMovieEngineGravity } from "@automovie/engine";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLeggedCeiling } from "./prepareLeggedCeiling";

// A projectile between equal-height supports one second apart reaches
// g / 8 above them at mid-flight. An interior limit above the trajectory
// cannot raise the apex, even with unequal spacing around the limit.
test("a support removes a downward velocity jump before playback", (): void => {
  const points: Map<number, number> = new Map([[17, 0], [17.25, 3], [18, 0]]);
  let reads: number = 0;
  const height: (t: number) => number = prepareLeggedCeiling(
    [...points.keys()],
    (t: number): number => {
      ++reads;
      return points.get(t)!;
    },
  );
  assert.equal(reads, 3);
  for (const time of [18, 17.5, 17, 17.5, 18]) {
    const expected: number = time === 17.5 ? AutoMovieEngineGravity.STANDARD / 8 : 0;
    assert.ok(nclose(height(time), expected, 1e-12));
  }
  assert.equal(reads, 3);
});

test("a lower intermediate support keeps its height and permits an upward impulse", (): void => {
  const height: (t: number) => number = prepareLeggedCeiling(
    [0, 0.5, 1],
    (t: number): number => t === 0.5 ? -1 : 0,
  );
  assert.equal(height(0.5), -1);
  assert.ok(nclose(height(0.25), height(0.75), 1e-12));
});
