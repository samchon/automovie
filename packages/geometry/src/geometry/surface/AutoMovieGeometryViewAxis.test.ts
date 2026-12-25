import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewAxis } from "./AutoMovieGeometryViewAxis";

describe("AutoMovieGeometryViewAxis", (): void => {
  test("verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals", (): void => {
    const horiz = AutoMovieGeometryViewAxis.horizontal();
    const hFrame = horiz.at(25);
    assert.deepEqual(hFrame.origin, [0, 25, 0]);
    assert.deepEqual(AutoMovieGeometryViewAxis.normal(hFrame), [0, 1, 0]);

    for (const scale of [0.1, 1, 10]) {
      const origin: AutoMovieVector3Tuple = [scale, 2 * scale, 3 * scale];
      const straight = AutoMovieGeometryViewAxis.straight(origin, [0, 0, 1], [0, 1, 0]);
      const sf = straight.at(5 * scale);
      assert.deepEqual(AutoMovieGeometryViewAxis.normal(sf), [1, 0, 0]);
      assert.ok(Math.abs(sf.origin[0] - 6 * scale) <= 1e-11 * scale);
      assert.ok(straight.jet !== undefined && straight.jet(5 * scale) !== null);

      const level = AutoMovieGeometryViewAxis.level(
        [
          { station: 0, value: 0 },
          { station: 10 * scale, value: 2 * scale },
        ],
        [
          { station: 0, value: 0 },
          { station: 10 * scale, value: -scale },
        ],
      );
      const lf = level.at(5 * scale);
      assert.ok(Math.abs(lf.origin[0] - scale) <= 1e-11 * scale);
      assert.ok(Math.abs(lf.origin[1] - 5 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(lf.origin[2] + 0.5 * scale) <= 1e-11 * scale);
      assert.ok(level.jet !== undefined && level.jet(5 * scale) !== null);

      const centres: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [0, 20 * scale, 0],
        [20 * scale, 20 * scale, 0],
      ];
      const halves: number[] = [3 * scale];
      const runRes = AutoMovieGeometryViewAxis.runs(centres, halves);
      assert.equal(runRes.success, true);
      if (runRes.success) {
        assert.equal(runRes.value.length, 2);
        assert.ok(runRes.value[0]!.to > 0 && runRes.value[1]!.end > runRes.value[0]!.end);
      }

      const jointRes = AutoMovieGeometryViewAxis.jointed(centres, halves, [0, 0, 1]);
      assert.equal(jointRes.success, true);
      if (jointRes.success) {
        const jf0 = jointRes.value.at(0);
        const jfMid = jointRes.value.at(20 * scale);
        assert.deepEqual(jf0.origin, [0, 0, 0]);
        assert.ok(Number.isFinite(jfMid.origin[0]) && Number.isFinite(jfMid.origin[1]));
        assert.ok(jointRes.value.jet !== undefined && jointRes.value.jet(20 * scale) !== null);
      }

      const minAxis = AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 10 * scale, point: [2 * scale, 10 * scale, 0] },
          { station: 20 * scale, point: [0, 20 * scale, 2 * scale] },
        ],
        [1, 0, 0],
        2 * scale,
      );
      const mf = minAxis.at(10 * scale);
      assert.ok(Math.abs(mf.origin[0] - 2 * scale) <= 1e-9 * scale);
      assert.ok(minAxis.jet !== undefined && minAxis.jet(10 * scale) !== null);
    }

    // Refusals: parallel up, NaN up, too few centres, negative/NaN half, non-positive/NaN step
    assert.equal(
      AutoMovieGeometryViewAxis.jointed([[0, 0, 0], [0, 10, 0]], [], [0, 1, 0]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewAxis.jointed([[0, 0, 0], [0, 10, 0]], [], [Number.NaN, 0, 1]).success,
      false,
    );
    assert.equal(AutoMovieGeometryViewAxis.runs([[0, 0, 0]], []).success, false);
    assert.equal(
      AutoMovieGeometryViewAxis.runs([[0, 0, 0], [0, 10, 0], [10, 10, 0]], [Number.NaN]).success,
      false,
    );
    assert.throws(() =>
      AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 10, point: [0, 10, 0] },
        ],
        [1, 0, 0],
        Number.NaN,
      ),
    );
  });
});
