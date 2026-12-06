import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceExcess } from "./preparePhysicalBalanceExcess";

describe("preparePhysicalBalanceExcess", () => {
  // Counter-clockwise in (x, z).
  const square: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 1, y: 0, z: 1 },
    { x: 0, y: 0, z: 1 },
  ];
  const excess = preparePhysicalBalanceExcess(square);

  test("reads no excess inside or on the polygon", () => {
    assert.equal(excess({ x: 0.5, y: 3, z: 0.5 }), 0);
    assert.equal(excess({ x: 1, y: 0, z: 0.5 }), 0);
  });

  test("reads the horizontal distance to the nearest edge outside", () => {
    assert.ok(Math.abs(excess({ x: 2, y: 0, z: 0.5 }) - 1) < 1e-12);
    assert.ok(Math.abs(excess({ x: 0.5, y: 0, z: -0.3 }) - 0.3) < 1e-12);
    assert.ok(Math.abs(excess({ x: 1.3, y: 0, z: 1.4 }) - 0.5) < 1e-12);
  });

  test("reads the distance to a segment, which holds no point inside", () => {
    const segment = preparePhysicalBalanceExcess([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ]);
    assert.ok(Math.abs(segment({ x: 0.5, y: 0, z: 0.5 }) - 0.5) < 1e-12);
  });

  test("reads an infinite excess for no polygon", () => {
    assert.equal(preparePhysicalBalanceExcess([])({ x: 0, y: 0, z: 0 }), Infinity);
  });
});
