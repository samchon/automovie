import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { axisEquineHeadReach } from "./axisEquineHeadReach";

describe("axisEquineHeadReach", (): void => {
  test("reads a bar's turned local +Y", (): void => {
    assert.ok(vclose(axisEquineHeadReach(AutoMovieEngineQuaternion.identity()), { x: 0, y: 1, z: 0 }, 1e-15));
    assert.ok(vclose(axisEquineHeadReach(AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90)), { x: 0, y: 0, z: 1 }, 1e-12));
  });
});
