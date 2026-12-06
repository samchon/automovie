import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { minimumSnapPrepare } from "./minimumSnapPrepare";

describe("minimumSnapPrepare", () => {
  const p = (x: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z: 0 });

  test("lays the zero-snap smoothstep between two rest keys", () => {
    const result = minimumSnapPrepare([{ time: 0, position: p(0) }, { time: 2, position: p(2) }]);
    assert.ok(result.success);
    const at = result.value.at;
    assert.ok(nclose(at(1).position.x, 1, 1e-12));
    assert.ok(nclose(at(0.5).position.x, 2 * (3 * 0.0625 - 2 * 0.015625), 1e-12));
    assert.ok(nclose(at(1).velocity.x, 1.5, 1e-12));
    assert.ok(nclose(at(1).snap.x, 0, 1e-9));
    assert.deepEqual(at(-1).position, p(0));
    assert.deepEqual(at(9).position, p(2));
  });

  test("passes every key and keeps velocity, acceleration and jerk continuous at an interior key", () => {
    const result = minimumSnapPrepare([
      { time: 0, position: p(0) },
      { time: 1, position: p(1, 2) },
      { time: 3, position: p(4, 0), velocity: p(0.5) },
    ]);
    assert.ok(result.success);
    const at = result.value.at;
    assert.deepEqual(at(1).position, p(1, 2));
    assert.deepEqual(at(3).velocity, p(0.5));
    const before = at(1 - 1e-7);
    const after = at(1 + 1e-7);
    for (const key of ["velocity", "acceleration", "jerk"] as const)
      assert.ok(nclose(before[key].x, after[key].x, 1e-4) && nclose(before[key].y, after[key].y, 1e-4), key);
  });

  test("refuses too few keys and keys out of order", () => {
    const one = minimumSnapPrepare([{ time: 0, position: p(0) }]);
    assert.ok(!one.success);
    assert.equal(one.type, "keys");
    const order = minimumSnapPrepare([{ time: 0, position: p(0) }, { time: 0, position: p(1) }]);
    assert.ok(!order.success);
    assert.equal(order.type, "seconds");
    assert.equal(order.axis, "keys[1].time");
  });

  test("refuses key intervals whose cost weight underflows", () => {
    const result = minimumSnapPrepare([{ time: 0, position: p(0) }, { time: 1e-60, position: p(1) }, { time: 1e60, position: p(2) }]);
    assert.ok(!result.success);
    assert.equal(result.type, "precision");
  });
});
