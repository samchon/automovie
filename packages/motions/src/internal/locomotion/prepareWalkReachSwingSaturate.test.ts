import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWalkReachSwingSaturate } from "./prepareWalkReachSwingSaturate";

/** Rounding of an exponential and a few sums, metres. */
const METRES: number = 1e-12;

/** Where saturation begins, metres. */
const FROM: number = 0.9;

/** The span never passed, metres. */
const LIMIT: number = 0.95;

describe("prepareWalkReachSwingSaturate", () => {
  // Unchanged up to `FROM`, then `LIMIT - w exp(-(d - FROM) / w)` with
  // `w = LIMIT - FROM`, so the reached ankle's velocity never jumps.
  const saturate: (d: number) => number = prepareWalkReachSwingSaturate(
    FROM,
    LIMIT,
  );

  test("reaches a span at or under the start as asked", () => {
    assert.equal(saturate(0.5), 0.5);
    assert.equal(saturate(FROM), FROM);
  });

  test("reaches the limit less w / e one width past the start", () => {
    assert.ok(
      Math.abs(saturate(LIMIT) - (LIMIT - (LIMIT - FROM) / Math.E)) <= METRES,
    );
  });

  test("keeps a slope of one on both sides of the start", () => {
    const h: number = 1e-8;
    const below: number = (saturate(FROM) - saturate(FROM - h)) / h;
    const above: number = (saturate(FROM + h) - saturate(FROM)) / h;
    assert.ok(Math.abs(below - 1) <= 1e-6);
    assert.ok(Math.abs(above - 1) <= 1e-4);
  });

  test("never passes the limit, and bounds plainly with no width", () => {
    assert.ok(saturate(1) < LIMIT);
    for (const d of [2, 10, 1e6]) assert.ok(saturate(d) <= LIMIT);
    assert.equal(prepareWalkReachSwingSaturate(LIMIT, LIMIT)(2), LIMIT);
  });
});
