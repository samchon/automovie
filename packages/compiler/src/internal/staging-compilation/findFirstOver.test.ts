import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { near } from "../test/trial/near";
import { findFirstOver } from "./findFirstOver";

/** A force of (3, 4 u, 0) in its first second and of (3, 4, 0) in its next one. */
const FORCE = {
  width: 3 as const,
  times: Float64Array.of(1, 2, 3),
  coefficients: Float64Array.of(3, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0),
};
const LIFE = { start: 1, end: 3 };
const TIME: number = 1e-6;

describe("The first second at which a force is over a bound", (): void => {
  test("its length counts and not one of its components", (): void => {
    near(findFirstOver(FORCE, Math.sqrt(9 + 4), LIFE, TIME)!, 1.5, 2 * TIME, "the second");
  });

  test("a force over it from the begin on is over it there", (): void => {
    assert.equal(findFirstOver(FORCE, 2, LIFE, TIME), 1);
    assert.equal(findFirstOver(FORCE, 4.5, { start: 2.25, end: 3 }, TIME), 2.25);
  });

  test("one that only reaches it, or passes it outside the time, is not", (): void => {
    assert.equal(findFirstOver(FORCE, 5, LIFE, TIME), null);
    assert.equal(findFirstOver(FORCE, 4.5, { start: 1, end: 1.5 }, TIME), null);
  });
});
