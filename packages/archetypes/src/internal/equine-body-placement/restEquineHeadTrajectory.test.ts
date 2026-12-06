import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { restEquineHeadTrajectory } from "./restEquineHeadTrajectory";

describe("restEquineHeadTrajectory", (): void => {
  test("turns neither the neck nor the head", (): void => {
    const rest: IEquineHeadReachTurn = restEquineHeadTrajectory();
    const point: IAutoMovieVector3 = { x: 0.3, y: -1.2, z: 2.5 };
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(rest.neck, point), point, 1e-15));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(rest.head, point), point, 1e-15));
  });
});
