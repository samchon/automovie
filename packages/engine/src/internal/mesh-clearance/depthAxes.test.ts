import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { depthAxes } from "./depthAxes";

describe("depthAxes", () => {
  test("orders the projected components so the depth axis comes last", () => {
    assert.deepEqual(depthAxes("x"), [1, 2, 0]);
    assert.deepEqual(depthAxes("y"), [2, 0, 1]);
    assert.deepEqual(depthAxes("z"), [0, 1, 2]);
  });
});
