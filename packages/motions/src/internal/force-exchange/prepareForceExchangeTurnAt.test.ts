import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareForceExchangeTurnAt } from "./prepareForceExchangeTurnAt";

describe("prepareForceExchangeTurnAt", () => {
  const axis = { x: 1, y: 0, z: 0 };

  test("does not turn at the starting angle", () => {
    const q = prepareForceExchangeTurnAt(axis, 0.4)(0.4);
    assert.ok(Math.abs(Math.abs(q.w) - 1) < 1e-12);
  });

  test("turns about the swing axis by the radians swung past the start", () => {
    const turn = prepareForceExchangeTurnAt(axis, 0.2);
    const q = turn(0.2 + Math.PI / 2);
    // A quarter turn about +X carries +Y to +Z and keeps the axis.
    const y = AutoMovieEngineQuaternion.rotateVector(q, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(y.x) < 1e-12 && Math.abs(y.y) < 1e-12 && Math.abs(y.z - 1) < 1e-12);
    const kept = AutoMovieEngineQuaternion.rotateVector(q, axis);
    assert.ok(Math.abs(kept.x - 1) < 1e-12 && Math.abs(kept.y) < 1e-12 && Math.abs(kept.z) < 1e-12);
  });

  test("turns back the other way for angles before the start", () => {
    const turn = prepareForceExchangeTurnAt(axis, 0.2);
    const y = AutoMovieEngineQuaternion.rotateVector(turn(0.2 - Math.PI / 2), { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(y.z + 1) < 1e-12);
  });
});
