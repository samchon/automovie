import type { IAutoMovieMotionHumanHandToFaceTask } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitTask } from "./admitTask";

describe("admitTask", () => {
  test("tags a bare name as a named task", () => {
    assert.deepEqual(admitTask("drink"), { type: "named", name: "drink" });
  });

  test("passes a tagged task through as given", () => {
    const task: IAutoMovieMotionHumanHandToFaceTask = { type: "named", name: "drink" };
    assert.equal(admitTask(task), task);
  });
});
