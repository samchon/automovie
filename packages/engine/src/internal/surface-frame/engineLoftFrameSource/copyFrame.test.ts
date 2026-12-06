import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { copyFrame } from "./copyFrame";

test("copies every number into fresh arrays", () => {
  const frame: IAutoMovieLoftSectionFrame = { origin: [1, 2, 3], u: [1, 0, 0], v: [0, 0, 1] };
  const copy: IAutoMovieLoftSectionFrame = copyFrame(frame);
  assert.deepEqual(copy, frame);
  assert.notEqual(copy.origin, frame.origin);
  assert.notEqual(copy.u, frame.u);
  assert.notEqual(copy.v, frame.v);
});
