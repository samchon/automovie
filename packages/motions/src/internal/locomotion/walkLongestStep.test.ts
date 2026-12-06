import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { WALK_CONTACT_FLEXION } from "./WALK_CONTACT_FLEXION";
import { WALK_REACH_EXTENSION } from "./WALK_REACH_EXTENSION";
import { walkLongestStep } from "./walkLongestStep";

test("reads the longest step per leg length from the reach and contact angles", () => {
  // Worked at the constants' own values: each angle's sine, summed.
  const expected: number =
    Math.sin((WALK_REACH_EXTENSION * Math.PI) / 180) + Math.sin((WALK_CONTACT_FLEXION * Math.PI) / 180);
  assert.equal(walkLongestStep(), expected);
  assert.ok(walkLongestStep() > 0 && walkLongestStep() < 2);
});
