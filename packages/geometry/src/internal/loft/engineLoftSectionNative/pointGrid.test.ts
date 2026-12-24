import * as AutoMovieGeometryLoftSectionNativeOperations from "../../../operations/AutoMovieGeometryLoftSectionNativeOperations";
import type { AutoMovieVector2Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pointGrid } from "./pointGrid";
import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";

const point = AutoMovieGeometryLoftSectionNativeOperations.point;

const asymmetric: IAutoMovieLoftViewRead.IValues = {
  extents: [103, 83, 92, 95],
  shoulders: [0.38, 0.41, 0.43, 0.35],
};

test("the support box contains each sampled conic point and preserves the phase reader", (): void => {
  const grid: ReturnType<typeof pointGrid> = pointGrid(asymmetric, 512);
  const direct: ReturnType<typeof point> = point(asymmetric);
  assert.ok(grid.success && direct.success);
  const bounds = grid.value.bounds;
  assert.ok(bounds);
  for (let k: number = 0; k < 512; k++) {
    const phi: number = (2 * Math.PI * k) / 512;
    const actual: IAutoMovieResult<AutoMovieVector2Tuple, IAutoMovieGeometryError, null> =
      grid.value.point(phi);
    assert.deepEqual(actual, direct.value(phi));
    assert.ok(actual.success);
    assert.ok(Math.abs(actual.value[0]) <= bounds[0]);
    assert.ok(Math.abs(actual.value[1]) <= bounds[1]);
  }
});

test("a chain, an interior blend sample or an uncertified grid requires individual reads", (): void => {
  for (const result of [
    pointGrid({ ...asymmetric, touch: [0, 0, 0, 0] }, 512),
    pointGrid(asymmetric, 1048576),
    pointGrid(asymmetric, 511),
  ]) {
    assert.ok(result.success);
    assert.equal(result.value.bounds, null);
  }
  assert.deepEqual(
    pointGrid({ ...asymmetric, extents: [0, 0, 0, 0] }, 512),
    point({ ...asymmetric, extents: [0, 0, 0, 0] }),
  );
});
