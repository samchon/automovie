import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { prepareSerpenoid } from "./prepareSerpenoid";

const side = { x: 1, y: 0, z: 0 };
const frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

test("link reads extend one shared prefix per time and leave later segments untouched", () => {
  const plan = prepareSerpenoid(Array(64).fill(0.25), 1, 1, 0, 40, 0, side, frame, 0, 3);
  assert.ok(plan);
  const parts = plan.parts();
  const rotate = vi.spyOn(Q, "rotateVector");
  try {
    parts[0]!.pose(1);
    assert.equal(rotate.mock.calls.length, 0);
    for (const part of parts) part.pose(1);
    assert.equal(rotate.mock.calls.length, 63);
    const tail = parts[63]!.pose(1);
    assert.equal(rotate.mock.calls.length, 63);
    parts[1]!.pose(2);
    assert.equal(rotate.mock.calls.length, 64);
    assert.deepEqual(parts[63]!.pose(1), tail);
  } finally {
    rotate.mockRestore();
  }
});

test("midpoint harmonic differences reproduce biased travelling headings", () => {
  const plan = prepareSerpenoid([0.25, 0.5], 1, -1, 0.25, 40, 0.1, side, frame, 0, 3);
  assert.ok(plan);
  for (const time of [0, 0.15, 1, 2.15]) {
    const heading = (s: number) => 0.1 * s * 180 / Math.PI + 40 * Math.cos(2 * Math.PI * (0.25 - time - s));
    assert.ok(Math.abs(plan.pose(time, ["a"]).travels.a! - (heading(0.5) - heading(0.125))) < 1e-12);
  }
  assert.equal(prepareSerpenoid([0.5, 0.5], 1, 1, 0, 100, 0, side, frame, 0, 3), null);
});
