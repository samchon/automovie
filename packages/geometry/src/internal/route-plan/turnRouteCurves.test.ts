import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IRoutePiece } from "./IRoutePiece";
import type { IRoutePose } from "./IRoutePose";
import { moveRoutePose } from "./moveRoutePose";
import { turnRouteCurves } from "./turnRouteCurves";

const lengthOf = (pieces: readonly IRoutePiece[]): number => pieces.reduce((sum, { length }) => sum + length, 0);

describe("turnRouteCurves", () => {
  it("ends at the asked pose from every side, on curves of the radius", () => {
    const from: IRoutePose = { x: 1, z: -2, heading: 0.4 };
    for (let i = 0; i < 400; ++i) {
      // Places over a square of 12 radii and headings all around, by irrational steps.
      const to: IRoutePose = { x: 1 + 12 * ((i * Math.SQRT2) % 1) - 6, z: -2 + 12 * ((i * Math.sqrt(3)) % 1) - 6, heading: 7 * i };
      for (const course of [0, Math.PI]) {
        const pieces = turnRouteCurves(from, to, 2, course);
        const end = pieces.reduce((pose, piece) => moveRoutePose(pose, piece), from);
        assert.ok(Math.hypot(end.x - to.x, end.z - to.z) <= 1e-5);
        assert.ok(Math.abs(Math.sin((end.heading - to.heading) / 2)) <= 1e-6);
        assert.ok(lengthOf(pieces) >= Math.hypot(to.x - from.x, to.z - from.z) - 1e-9);
        for (const { length, turn } of pieces) assert.ok(turn === 0 || Math.abs(length / Math.abs(turn) - 2) <= 1e-9);
      }
    }
  });

  it("finds the ways that are known without it", () => {
    const from: IRoutePose = { x: 0, z: 0, heading: 0 };
    assert.deepEqual(turnRouteCurves(from, from, 1, 0), []);
    const line = turnRouteCurves(from, { x: 0, z: 5, heading: 0 }, 1, 0);
    assert.ok(Math.abs(lengthOf(line) - 5) <= 1e-9);
    // Half a circle to the side, and a quarter of one.
    const half = turnRouteCurves(from, { x: 2, z: 0, heading: Math.PI }, 1, 0);
    assert.ok(Math.abs(lengthOf(half) - Math.PI) <= 1e-6);
    const quarter = turnRouteCurves(from, { x: 1, z: 1, heading: Math.PI / 2 }, 1, 0);
    assert.ok(Math.abs(lengthOf(quarter) - Math.PI / 2) <= 1e-6);
    // The same line backwards.
    const back = turnRouteCurves(from, { x: 0, z: -5, heading: 0 }, 1, Math.PI);
    assert.ok(Math.abs(lengthOf(back) - 5) <= 1e-9);
  });
});
