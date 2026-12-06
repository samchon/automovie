import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addGazeTwist } from "./addGazeTwist";

test("adds the twist to the joint's third angle and keeps the other two", () => {
  assert.deepEqual(addGazeTwist([1, 2, 3], 10), [1, 2, 13]);
  assert.deepEqual(addGazeTwist(undefined, -5), [0, 0, -5]);
});
