import type { IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureFrameMidline } from "./humanTrunkFeatureFrameMidline";

test("Midline feature frame faces forward on the front", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameMidline(
    1100,
    95,
    "front",
  );
  assert.deepEqual(f.origin, [95, 1100, 0]);
  assert.deepEqual(f.axis, [1, 0, 0]);
  assert.deepEqual(f.up, [0, 1, 0]);
  assert.deepEqual(f.lateral, [0, 0, 1]);
});

test("Midline feature frame faces backward on the back, right-handed", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameMidline(
    1300,
    -110,
    "back",
  );
  assert.deepEqual(f.origin, [-110, 1300, 0]);
  assert.deepEqual(f.axis, [-1, 0, 0]);
  assert.deepEqual(f.up, [0, 1, 0]);
  assert.deepEqual(f.lateral, [0, 0, -1]);
});
