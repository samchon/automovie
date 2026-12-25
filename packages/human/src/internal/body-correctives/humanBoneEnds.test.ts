import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBoneEnds } from "./humanBoneEnds";

test("both knees bare an end as broad as the knee is stated, in metres", (): void => {
  assert.deepEqual(
    humanBoneEnds({ kneeBreadth: 90 }).map(({ bone, breadth }) => [bone, breadth]),
    [["leftLowerLeg", 0.09], ["rightLowerLeg", 0.09]],
  );
});
