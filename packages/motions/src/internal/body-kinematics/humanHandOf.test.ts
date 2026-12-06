import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanHandOf } from "./humanHandOf";

test("names each side's own hand bone", () => {
  assert.deepEqual([humanHandOf("left"), humanHandOf("right")], ["leftHand", "rightHand"]);
});
