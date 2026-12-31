import assert from "node:assert/strict";
import { test } from "vitest";

import { mapRootCurve } from "./mapRootCurve";

test("a mirrored root carries its held end as a place and its next pass as a difference", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const mapped = mapRootCurve({
    kind: "place", width: 3, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(2, 3, 0, 0, 4, 5, 0, 0, 6, 7, 0, 0),
    terminal: Float64Array.of(8, 9, 10),
    repeats: { count: 3, rise: Float64Array.of(3, 5, 7) },
  }, {
    hand: -1, left: identity, right: identity,
    from: { x: 1, y: 2, z: 3 }, origin: { x: 10, y: 20, z: 30 },
  });
  assert.deepEqual(mapped.terminal, Float64Array.of(3, 13, 23));
  assert.deepEqual(mapped.repeats, { count: 3, rise: Float64Array.of(-3, -5, -7) });
  assert.deepEqual([mapped.coefficients[0], mapped.coefficients[1]], [9, -3]);
});
