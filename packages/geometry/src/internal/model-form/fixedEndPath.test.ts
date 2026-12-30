import assert from "node:assert/strict";
import { test } from "vitest";

import { linearForms } from "./linearForms";
import { pathPoints } from "./pathPoints";

test("a fixed-end parabola keeps both endpoints and cancels the moving support angle", () => {
  const half = 0.86;
  const rise = 0.2;
  for (const offset of [0, 0.3])
    for (const travel of [0, 0.16, 0.51])
      for (const side of [-1, 1])
        for (const vertical of [true, false]) {
          const reach = half - offset;
          const sign = vertical ? 1 : -1;
          const root = { x: 1, y: -2, z: 3 };
          const tip = {
            x: root.x + (vertical ? 0 : side * reach),
            y: root.y + (vertical ? side * reach : 0),
            z: root.z + sign * rise,
          };
          const shape = {
            type: "path" as const, points: [root, tip], radius: 0.01, round: true,
            fixedEnds: { pull: { x: 0, y: 0, z: sign * 2 }, offset, travel, segments: 8 },
          };
          const points = pathPoints(shape);
          assert.equal(points.length, 9);
          assert.deepEqual(points[0], root);
          assert.deepEqual(points[8], tip);
          assert.equal(linearForms(shape).length, 8);
          // Independently bisect the circle by the measured length to the slider.
          const chord = Math.hypot(reach, rise);
          const rest = Math.atan2(rise, reach);
          let low = rest;
          let high = Math.PI / 2;
          for (let i = 0; i < 60; ++i) {
            const angle = (low + high) / 2;
            const span = Math.hypot(offset + chord * Math.cos(angle), rise + travel - chord * Math.sin(angle));
            if (span > half) low = angle;
            else high = angle;
          }
          const slope = (i: number): number => {
            const point = points[i]!;
            const out = side * (vertical ? point.y - root.y : point.x - root.x);
            assert.ok(Math.abs(out - reach * i / 8) < 1e-12);
            return sign * (point.z - root.z) / out;
          };
          const tangent = Math.atan(2 * slope(1) - slope(2));
          // The derivative of a quadratic is recovered exactly by these two secants,
          // apart from binary64 rounding of translated coordinates and angles.
          assert.ok(Math.abs(tangent + low - rest) < 1e-12);
          const world = rest - tangent;
          assert.ok(Math.abs(Math.hypot(
            offset + chord * Math.cos(world), rise + travel - chord * Math.sin(world),
          ) - half) < 1e-12);
        }
});

test("a fixed-end path refuses missing, parallel, closed and unreachable spans", () => {
  const points = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0.2 }];
  const fixedEnds = { pull: { x: 0, y: 0, z: 1 }, offset: 0, travel: 0.4, segments: 8 };
  assert.throws(() => pathPoints({ points: points.slice(1), fixedEnds }), /two endpoints/);
  assert.throws(() => pathPoints({ points, fixedEnds, closed: true }), /cannot close/);
  for (const change of [{ pull: points[1]! }, { pull: points[0]! }, { travel: 10 }, { segments: 1.5 }, { offset: -1 }])
    assert.throws(() => pathPoints({ points, fixedEnds: { ...fixedEnds, ...change } }), RangeError);
});
