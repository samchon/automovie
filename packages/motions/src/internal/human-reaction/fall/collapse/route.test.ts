import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { route } from "./route";

test("goes onto the seat then the back when falling backward, on either side", () => {
  for (const side of ["left", "right"] as const)
    assert.deepEqual(route("backward", side), [
      { posture: "sit", time: "knees" },
      { posture: "supine", time: "down" },
    ]);
});

test("lands on the knees before lying face down forward or on the falling side sideways", () => {
  assert.deepEqual(route("forward", "right").map((stage) => stage.posture), ["kneel", "prone"]);
  assert.deepEqual(route("sideways", "left").map((stage) => stage.posture), ["kneel", "lateralLeft"]);
  assert.deepEqual(route("sideways", "right").map((stage) => stage.posture), ["kneel", "lateralRight"]);
});
