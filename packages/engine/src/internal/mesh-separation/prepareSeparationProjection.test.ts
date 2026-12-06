import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISeparationProjection } from "./ISeparationProjection";
import { prepareSeparationProjection } from "./prepareSeparationProjection";

describe("prepareSeparationProjection", () => {
  test("encloses every query point's projection and the direction's norm", () => {
    const points: IAutoMovieVector3[] = [{ x: 1, y: 2, z: 3 }, { x: 2, y: -1, z: 4 }, { x: 0, y: 5, z: 1 }];
    // Along y from the first point the projections are 0, -3 and 3.
    const projection: ISeparationProjection = prepareSeparationProjection(points, points[0]!, { x: 0, y: 1, z: 0 });
    assert.ok(projection.low <= -3 && projection.low > -3 - 1e-14);
    assert.ok(projection.high >= 3 && projection.high < 3 + 1e-14);
    assert.ok(projection.normUpper >= 1 && projection.normUpper - 1 < 1e-15);
  });
});
