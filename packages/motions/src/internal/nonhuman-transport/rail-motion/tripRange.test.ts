import assert from "node:assert/strict";
import { test } from "vitest";


import type { AutoMovieMotionRail } from "../../../primitives/entity/vehicle/AutoMovieMotionRail";
import { tripRange } from "./tripRange";

function trip(from: number, to: number, closed: boolean): AutoMovieMotionRail.ITrip {
  return {
    path: {
      length: 12,
      closed,
      at: () => assert.fail("Trip admission only reads the track limits"),
      nearest: () => assert.fail("Trip admission only reads the track limits"),
    },
    run: {
      from,
      to,
      start: 2,
      rate: 3,
      acceleration: 2,
      jerk: 1,
    },
  };
}

test("admits either trip direction at the exact open track limits", () => {
  assert.equal(tripRange(trip(3, 12, false), 3), null);
  assert.equal(tripRange(trip(12, 3, false), 3), null);
  assert.equal(tripRange(trip(-2, 15, true), 3), null);
});

test("gives the first offending endpoint and the available head range", () => {
  for (const [from, to, axis, value] of [
    [2, 15, "run.from", 2],
    [6, 15, "run.to", 15],
  ] as const) {
    const refusal = tripRange(trip(from, to, false), 3);
    assert.equal(refusal?.cause, "head");
    assert.equal(refusal?.axis, axis);
    assert.equal(refusal?.value, value);
    assert.deepEqual(refusal?.feasible, {
      kind: "range",
      minimum: 3,
      maximum: 12,
      unit: "m",
    });
  }
});
