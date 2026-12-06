import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { project } from "./project";

void test("covers the extreme corner projections along a unit axis", (): void => {
  const square = [{ u: 0, v: 0 }, { u: 2, v: 0 }, { u: 2, v: 2 }, { u: 0, v: 2 }];
  assert.deepEqual(project(square, { u: 1, v: 0 }), { min: 0, max: 2 });
  assert.deepEqual(project(square, { u: 0, v: -1 }), { min: -2, max: 0 });
});
