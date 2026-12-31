import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { bareHumanRibs } from "./bareHumanRibs";
import type { shapeHumanLimb } from "./shapeHumanLimb";

test("opposite rib rays at equal offsets share one bell without regrouping overlapping muscles", () => {
  const radii = Float64Array.from({ length: 360 }, (_, i) => 103 + (i % 13) / 7);
  const mark = (direction: number, height = 4, width = 18.5, place = 2.18): shapeHumanLimb.ILift =>
    [{ place, direction, width, above: 0.48, below: 0.362 }, height];
  for (const muscles of [
    [mark(343), mark(-163)],
    [mark(343), mark(-163), mark(0), mark(180)],
    [mark(15), mark(90, -2), mark(109, -2, 31), mark(-15, -2, 31, 1.78)],
    [mark(0.9), mark(179.1)],
  ]) {
    const place = 2;
    const expected = radii.map((radius, i) => {
      for (const [m, height] of muscles) {
        const along = (place - m.place) / (place < m.place ? m.above : m.below);
        const turn = AutoMovieGeometryMath.shortestDegrees(i - m.direction) / m.width;
        radius -= height * AutoMovieGeometryMath.exp(-along * along - turn * turn);
      }
      return radius;
    });
    const whole = muscles.every(([m]) => Number.isInteger(m.direction));
    const terms = whole ? 181 : 360;
    const exp = vi.spyOn(AutoMovieGeometryMath, "exp");
    try {
      assert.deepEqual(bareHumanRibs(radii, place, muscles), expected);
      assert.ok(exp.mock.calls.length <= terms * muscles.length, String(exp.mock.calls.length));
      exp.mockClear();
      const read = bareHumanRibs.prepare(muscles);
      const same = whole && muscles.every(([, height]) => height === 4);
      for (let trial = 0; trial < 2; ++trial) {
        read(radii, place, (bare) => {
          assert.deepEqual(bare, expected);
          return 0;
        });
        assert.ok(exp.mock.calls.length <= (trial ? 0 : terms * (same ? 1 : muscles.length)), String(exp.mock.calls.length));
        exp.mockClear();
      }
    } finally {
      exp.mockRestore();
    }
  }
});
