import assert from "node:assert/strict";
import { test } from "node:test";

import type { IHumanLegKeys } from "../prepared-tracks/IHumanLegKeys";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { settleHumanLegAngle } from "./settleHumanLegAngle";

/** Leg keys from 1 s to 4 s; the keys themselves are not read. */
function legs(settled?: number): IHumanLegKeys {
  return settled === undefined
    ? { side: "left", keys: [], start: 1, end: 4 }
    : { side: "left", keys: [], start: 1, end: 4, settled };
}

test("holds the angle when the legs never settle", () => {
  const read = prepareReadPreparedScalar(settleHumanLegAngle(12, legs()));
  for (const t of [0, 1, 2.5, 9]) assert.equal(read(t), 12);
});

test("settles the angle from the start to zero at the settled second", () => {
  const read = prepareReadPreparedScalar(settleHumanLegAngle(12, legs(3)));
  assert.equal(read(1), 12);
  assert.ok(Math.abs(read(3)) < 1e-12);
  const middle: number = read(2);
  assert.ok(middle > 0 && middle < 12, `${middle}`);
  // Stops settle symmetrically about the window's middle.
  assert.ok(Math.abs(middle - 6) < 1e-9, `${middle}`);
  assert.ok(Math.abs(read(5)) < 1e-12);
});
