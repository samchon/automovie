import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { axisEquineHeadReach } from "./axisEquineHeadReach";

describe("axisEquineHeadReach", (): void => {
  test("reads a bar's turned local +Y", (): void => {
    assert.ok(vclose(axisEquineHeadReach(AutoMovieEngineQuaternion.identity()), { x: 0, y: 1, z: 0 }, 1e-15));
    assert.ok(vclose(axisEquineHeadReach(AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90)), { x: 0, y: 0, z: 1 }, 1e-12));
  });
});
