import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { planHangBracedLevel } from "./planHangBracedLevel";

test("drops the vertical and keeps a unit horizontal heading", () => {
  const level: IAutoMovieVector3 = planHangBracedLevel({ x: 3, y: 7, z: -4 });
  assert.ok(Math.abs(level.x - 0.6) <= 1e-12);
  assert.equal(level.y, 0);
  assert.ok(Math.abs(level.z + 0.8) <= 1e-12);
});
