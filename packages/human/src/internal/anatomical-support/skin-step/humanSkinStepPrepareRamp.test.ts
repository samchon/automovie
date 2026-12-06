import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanSkinStepPrepareRamp } from "./humanSkinStepPrepareRamp";

void test("maps signed skin coordinates to fixed quintic blends and clamps both ends", () => {
  const blend = humanSkinStepPrepareRamp();
  assert.deepEqual(
    [-Infinity, -2, -1, -0.5, -0, 0.5, 1, 2, Infinity].map(blend),
    [0, 0, 0, 53 / 512, 0.5, 459 / 512, 1, 1, 1],
  );
});
