import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { ICoordinate } from "./ICoordinate";
import { leg } from "./leg";

describe("leg", () => {
  test("weights a ranged leg coordinate by the inverse squared span and scales its finite-difference step", () => {
    const coord: ICoordinate = leg({ min: -10, max: 120 }, 30);
    assert.equal(coord.start, 30);
    assert.equal(coord.min, -10);
    assert.equal(coord.max, 120);
    assert.equal(coord.span, 130);
    assert.ok(Math.abs(coord.weight - 1 / 16900) <= 1e-18);
    assert.ok(Math.abs(coord.step - 130 * Math.cbrt(Number.EPSILON)) <= 1e-18);
  });

  test("locks an unranged joint at its starting angle with zero weight and zero step", () => {
    const fixed: ICoordinate = leg(undefined, 30);
    assert.deepEqual(fixed, {
      start: 30,
      min: 30,
      max: 30,
      span: 0,
      weight: 0,
      step: 0,
    });
  });
});
