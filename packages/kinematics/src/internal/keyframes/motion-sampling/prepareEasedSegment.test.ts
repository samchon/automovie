import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieEasing, IAutoMovieKeyframe } from "@automovie/interface";

import { prepareEasedSegment } from "./prepareEasedSegment";

function key(
  time: number,
  easing: AutoMovieEasing,
  bezier: [number, number, number, number] | null = null,
): IAutoMovieKeyframe {
  return {
    time,
    easing,
    bezier,
    expression: null,
    pose: { skeleton: "human", joints: [], root: null },
  };
}

describe("prepareEasedSegment", () => {
  const interior = (u: number): number => 10 * u;

  test("steps at the closing second even when a prior ratio rounds to one", () => {
    const step: (t: number) => number = prepareEasedSegment(
      key(2 ** -54, "step"),
      key(1 - 2 ** -53, "linear"),
      interior,
    );
    assert.equal(step(1 - 2 ** -52), 0);
    assert.equal(step(1 - 2 ** -53), 10);
  });

  test("reads the interior at the near key's eased share of the span", () => {
    // 2 s is halfway through [1, 3]; ease-in squares it.
    assert.equal(prepareEasedSegment(key(1, "easeIn"), key(3, "linear"), interior)(2), 2.5);
    assert.equal(prepareEasedSegment(key(1, "linear"), key(3, "easeIn"), interior)(2), 5);
  });

  test("uses the near key's Bezier points, and is linear without them", () => {
    const diagonal = prepareEasedSegment(key(1, "cubicBezier", [0, 0, 1, 1]), key(3, "linear"), interior);
    assert.ok(Math.abs(diagonal(1.5) - 2.5) <= 1e-4);
    assert.equal(prepareEasedSegment(key(1, "cubicBezier"), key(3, "linear"), interior)(1.5), 2.5);
  });
});
