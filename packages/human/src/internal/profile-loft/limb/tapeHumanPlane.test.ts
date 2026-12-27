import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { tapeHumanPlane } from "./tapeHumanPlane";

test.each([1, -1])("a cut stays within twelve rows in direction %s and reports the first gap", (sign): void => {
  for (const level of [20, 12, 0, 11.5]) {
    const reads = new Set<string>();
    const missed: number[] = [];
    const at = (place: number, turn: number): AutoMovieVector3Tuple => {
      assert.ok(Math.abs(place) <= 12);
      const key: string = place + "/" + turn;
      assert.ok(!reads.has(key));
      reads.add(key);
      const angle: number = turn * Math.PI / 180;
      return [50 * AutoMovieGeometryMath.cos(angle), place, 50 * AutoMovieGeometryMath.sin(angle)];
    };
    const tape = tapeHumanPlane({ at }, { point: [0, level * sign, 0], normal: [0, 1, 0] }, 0, 1, (turn) => missed.push(turn));
    assert.equal(reads.size, 36 * (level === 0 ? 1 : 13));
    if (level === 20) {
      assert.equal(tape, null);
      assert.deepEqual(missed, [0]);
    } else {
      assert.ok(tape !== null && Math.abs(tape - 100 * Math.PI) < 0.05);
      assert.deepEqual(missed, []);
    }
  }
});
