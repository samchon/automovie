import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { bridgeIsClear } from "./bridgeIsClear";
import { bridgeIsOpen } from "./bridgeIsOpen";

const p = (x: number, y: number): IAutoMovieVector2 => ({ x, y });

/** A square whose first hole hangs on corner 0 already, and a second hole beside it. */
const points: IAutoMovieVector2[] = [
  p(0, 0), p(10, 0), p(10, 10), p(0, 10),
  p(4, 4), p(4, 6), p(6, 6), p(6, 4),
  p(1, 5), p(1, 7), p(2, 6),
];
const ring: number[] = [0, 4, 5, 6, 7, 4, 0, 1, 2, 3];
const loops: number[][] = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10]];

describe("bridgeIsOpen", () => {
  test("leaves a corner that carries a bridge from the place that faces the hole", () => {
    const pending: Set<number> = new Set([2]);
    // Both places of corner 0 stand at (0, 0); the hole lies above the first bridge.
    assert.equal(bridgeIsOpen(points, ring, loops, pending, 2, 0, 0), true);
    assert.equal(bridgeIsOpen(points, ring, loops, pending, 2, 6, 0), false);
    // The search that allows for rounding takes no corner twice.
    const shapes: IAutoMovieVector2[][] = loops.map((loop) => loop.map((index) => points[index]!));
    assert.equal(bridgeIsClear(points, shapes, ring, loops, pending, 2, 0, 0), false);
  });

  test("meets an edge of the ring, of the hole itself and of another hole", () => {
    const outer: number[] = [0, 1, 2, 3];
    const pending: Set<number> = new Set([1, 2]);
    // From corner 2 the first hole hides the second, and each hole its own far corners.
    assert.equal(bridgeIsOpen(points, outer, loops, pending, 1, 2, 2), true);
    assert.equal(bridgeIsOpen(points, outer, loops, pending, 1, 2, 0), false);
    assert.equal(bridgeIsOpen(points, outer, loops, pending, 2, 1, 1), false);
  });
});
