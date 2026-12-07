import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanDanceFootKey } from "@automovie/interface";

import { prepareDanceFootworkLast } from "./prepareDanceFootworkLast";

describe("prepareDanceFootworkLast", () => {
  test("selects the latest key arrived at or before t and clamps pre-first queries to index 0", () => {
    const place = {
      ankle: { x: 0, y: 0.08, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
      toes: 0,
    };
    const keys: readonly IAutoMovieMotionHumanDanceFootKey[] = [
      { time: 0, leave: 0.4, place, bears: true, clearance: 0 },
      { time: 0.8, leave: 1.2, place, bears: true, clearance: 0.04 },
      { time: 1.6, leave: 2.0, place, bears: false, clearance: 0.05 },
    ];
    const lastOf: (t: number) => number = prepareDanceFootworkLast(keys);

    assert.equal(lastOf(-0.5), 0);
    assert.equal(lastOf(0), 0);
    assert.equal(lastOf(0.799), 0);
    assert.equal(lastOf(0.8), 1);
    assert.equal(lastOf(1.599), 1);
    assert.equal(lastOf(1.6), 2);
    assert.equal(lastOf(5.0), 2);
  });
});
