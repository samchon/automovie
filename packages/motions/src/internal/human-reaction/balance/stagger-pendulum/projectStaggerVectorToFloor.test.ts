import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { projectStaggerVectorToFloor } from "./projectStaggerVectorToFloor";

test("drops the vertical component and keeps the floor components", () => {
  const given: IAutoMovieVector3 = { x: 1.5, y: -2, z: -3.25 };
  const projected: IAutoMovieVector3 = projectStaggerVectorToFloor(given);
  assert.deepEqual(projected, { x: 1.5, y: 0, z: -3.25 });
  assert.notEqual(projected, given);
  assert.deepEqual(given, { x: 1.5, y: -2, z: -3.25 });
});

test("is idempotent", () => {
  const once: IAutoMovieVector3 = projectStaggerVectorToFloor({ x: 2, y: 7, z: 4 });
  assert.deepEqual(projectStaggerVectorToFloor(once), once);
});
