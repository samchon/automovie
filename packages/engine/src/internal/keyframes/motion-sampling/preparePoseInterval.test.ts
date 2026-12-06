import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareJointIndex } from "./prepareJointIndex";
import { preparePoseInterval } from "./preparePoseInterval";

describe("preparePoseInterval", () => {
  test("lerps each bone of either pose in first-seen order, an unset side at 0", () => {
    const from: IAutoMoviePose = {
      skeleton: "stale",
      root: null,
      joints: [
        { bone: "neck", flexion: 10, abduction: null, twist: null },
        { bone: "neck", flexion: 30, abduction: null, twist: 4 },
      ],
    };
    const to: IAutoMoviePose = {
      skeleton: "stale",
      root: null,
      joints: [{ bone: "head", flexion: 8, abduction: null, twist: null }],
    };
    // The neck lerps from its last record to nothing; the head from nothing.
    assert.deepEqual(preparePoseInterval("human", prepareJointIndex(from), prepareJointIndex(to))(0.25), {
      skeleton: "human",
      root: null,
      joints: [
        { bone: "neck", flexion: 22.5, abduction: null, twist: 3 },
        { bone: "head", flexion: 2, abduction: null, twist: null },
      ],
    });
  });
});
