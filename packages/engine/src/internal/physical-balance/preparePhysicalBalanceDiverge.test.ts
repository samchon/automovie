import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceDiverge } from "./preparePhysicalBalanceDiverge";

describe("preparePhysicalBalanceDiverge", () => {
  // Counter-clockwise in (x, z).
  const square: IAutoMovieVector3[] = [
    { x: -0.1, y: 0, z: -0.1 },
    { x: 0.1, y: 0, z: -0.1 },
    { x: 0.1, y: 0, z: 0.1 },
    { x: -0.1, y: 0, z: 0.1 },
  ];
  const capture: IAutoMovieVector3 = { x: 0.3, y: 0.02, z: 0 };

  test("drives the capture point away from its nearest pressure by e to the omega t", () => {
    // Pressure (0.1, 0); after ln 2 the 0.2 offset doubles.
    const out = preparePhysicalBalanceDiverge(capture, square)(Math.LN2);
    assert.ok(Math.abs(out.x - 0.5) < 1e-12);
    assert.equal(out.y, 0.02);
    assert.ok(Math.abs(out.z) < 1e-12);
  });

  test("keeps the capture point at or before now", () => {
    const diverge = preparePhysicalBalanceDiverge(capture, square);
    assert.deepEqual(diverge(0), capture);
    assert.deepEqual(diverge(-1), capture);
    assert.notEqual(diverge(0), capture);
  });

  test("keeps a capture point held inside the polygon", () => {
    const inside = { x: 0.05, y: 0, z: -0.02 };
    assert.deepEqual(preparePhysicalBalanceDiverge(inside, square)(2), inside);
  });

  test("keeps the capture point without a polygon", () => {
    assert.deepEqual(preparePhysicalBalanceDiverge(capture, [])(1), capture);
  });
});
