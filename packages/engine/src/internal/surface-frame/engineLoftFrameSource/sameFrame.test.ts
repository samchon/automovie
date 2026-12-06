import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameFrame } from "./sameFrame";

const FRAME: IAutoMovieLoftSectionFrame = { origin: [1, 2, 3], u: [1, 0, 0], v: [0, 0, 1] };

test("accepts only exactly equal numbers", () => {
  assert.equal(sameFrame({ origin: [1, 2, 3], u: [1, 0, 0], v: [0, 0, 1] }, FRAME), true);
  assert.equal(sameFrame({ origin: [1, 2, 3 + 4.5e-16], u: [1, 0, 0], v: [0, 0, 1] }, FRAME), false);
  assert.equal(sameFrame({ origin: [1, 2, 3], u: [1, 0, 0], v: [0, 1e-300, 1] }, FRAME), false);
});

test("treats an absent layer frame as different", () => {
  assert.equal(sameFrame(undefined, FRAME), false);
});
