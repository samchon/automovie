import assert from "node:assert/strict";
import { test } from "node:test";

import { unwrapHumanAngle } from "./unwrapHumanAngle";

test("moves an angle by whole turns to lie within half a turn of its neighbour", () => {
  const turn: number = 2 * Math.PI;
  // Already near: unchanged.
  assert.equal(unwrapHumanAngle(0, 0.5), 0.5);
  // 350° beside 10° reads as −10°.
  assert.ok(Math.abs(unwrapHumanAngle(0.2, (350 * Math.PI) / 180) - (-10 * Math.PI) / 180) < 1e-12);
  // Several turns away in either direction.
  assert.ok(Math.abs(unwrapHumanAngle(3 * turn, 0.25) - (3 * turn + 0.25)) < 1e-12);
  assert.ok(Math.abs(unwrapHumanAngle(-2 * turn + 1, 1) - (-2 * turn + 1)) < 1e-12);
  // The result always lies within half a turn of the neighbour.
  for (const near of [-7, -1, 0, 2.5, 9])
    for (const value of [-20, -3, 0.1, 4, 13]) {
      const got: number = unwrapHumanAngle(near, value);
      assert.ok(Math.abs(got - near) <= Math.PI + 1e-12, `${near}, ${value}`);
      const turns: number = (got - value) / turn;
      assert.ok(Math.abs(turns - Math.round(turns)) < 1e-9, `${near}, ${value}`);
    }
});
