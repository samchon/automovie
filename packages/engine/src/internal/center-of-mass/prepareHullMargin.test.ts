import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHullMargin } from "./prepareHullMargin";

// A 2 m square on the ground plane, centred on the origin.
const SQUARE = [
  { x: -1, y: 0, z: -1 },
  { x: 1, y: 0, z: -1 },
  { x: 1, y: 0, z: 1 },
  { x: -1, y: 0, z: 1 },
];

describe("prepareHullMargin", () => {
  test("is the distance to the nearest edge inside the hull and its negative outside", () => {
    const margin = prepareHullMargin(SQUARE);
    assert.ok(Math.abs(margin({ x: 0, y: 0, z: 0 }) - 1) <= 1e-12);
    assert.ok(Math.abs(margin({ x: 0.5, y: 3, z: 0 }) - 0.5) <= 1e-12);
    assert.ok(Math.abs(margin({ x: 3, y: 0, z: 0 }) + 2) <= 1e-12);
  });

  test("is never positive for a support of fewer than three points", () => {
    const margin = prepareHullMargin(SQUARE.slice(0, 2));
    assert.ok(margin({ x: 0, y: 0, z: -1 }) <= 0);
    assert.ok(Math.abs(margin({ x: 0, y: 0, z: 0 }) + 1) <= 1e-12);
  });
});
