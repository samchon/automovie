import type { IAutoMovieProjectionIntervals, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit.ts";
import { boundProjectionSeparation } from "./boundProjectionSeparation";
import { measureProjectionIntervals } from "./measureProjectionIntervals";

test("directed intervals enclose signed projections in the supplied frame", () => {
  const points: IAutoMovieVector3[] = [{ x: 3, y: 5, z: 11 }, { x: 0, y: 9, z: 13 }];
  const measured: IAutoMovieProjectionIntervals = measureProjectionIntervals(
    points,
    { x: 2, y: -4, z: 0 },
    { x: 1, y: 1, z: 100 },
  );
  // Scaling makes the projection (x - 1) / 2 - (y - 1).
  for (const [i, expected] of [-3, -8.5].entries()) {
    const [low, high] = measured.intervals[i]!;
    assert.ok(low <= expected && high >= expected && high - low < 1e-13);
  }
  const norm: number = Math.sqrt(1.25);
  assert.ok(measured.normUpper >= norm && measured.normUpper - norm < 1e-13);
});

test("a projection gap is conservative and contact has no positive bound", () => {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const above: IAutoMovieVector3 = { x: 35, y: -2, z: 1 };
  const separated: number = boundProjectionSeparation([origin], [above], axis);
  assert.ok(separated > 1 - 1e-13 && separated <= 1);
  assert.equal(boundProjectionSeparation([origin, above], [above], axis), 0);
});
