import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewJointedPath } from "./AutoMovieGeometryViewJointedPath";

describe("AutoMovieGeometryViewJointedPath", (): void => {
  test("verifies prepare, create and integrate across scales, axes and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const centres: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [0, 30 * scale, 0],
        [30 * scale, 30 * scale, 0],
      ];
      const halves: number[] = [4 * scale];
      const prepared = AutoMovieGeometryViewJointedPath.prepare(centres, halves);
      assert.equal(prepared.success, true);
      if (!prepared.success) continue;

      const { directions, turns } = prepared.value;
      assert.equal(turns.length, 1);
      assert.ok(turns[0]!.setback > 0);

      const disp = AutoMovieGeometryViewJointedPath.integrate(
        directions[0]!,
        turns[0]!,
        2 * turns[0]!.half,
      );
      assert.ok(disp[0] > 0 && disp[1] > 0 && Math.abs(disp[2]) <= 1e-12 * scale);

      const axis = AutoMovieGeometryViewJointedPath.create(
        centres[0]!,
        directions[0]!,
        [0, 0, 1],
        turns,
      );
      const startFrame = axis.at(0);
      assert.deepEqual(startFrame.origin, [0, 0, 0]);
      const midTurn = axis.at(turns[0]!.start + turns[0]!.half);
      assert.ok(midTurn.origin[0] > 0 && midTurn.origin[1] > 0);
      const jetMid = axis.jet?.(turns[0]!.start + turns[0]!.half) ?? null;
      assert.ok(jetMid !== null);
    }

    // Refusals: < 2 centres, coincident centres, opposite turn, NaN half-length, overrun setback
    assert.equal(AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0]], []).success, false);
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0], [0, 0, 0]], []).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0], [0, 10, 0], [0, 0, 0]], [1]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare(
        [[0, 0, 0], [0, 10, 0], [10, 10, 0]],
        [Number.NaN],
      ).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewJointedPath.prepare([[0, 0, 0], [0, 10, 0], [10, 10, 0]], [20]).success,
      false,
    );
  });
});
