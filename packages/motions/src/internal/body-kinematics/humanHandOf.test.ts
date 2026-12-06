import { assert, test } from "../../../../../test/src/support/unit";
import { humanHandOf } from "./humanHandOf";

test("names each side's own hand bone", () => {
  assert.deepEqual([humanHandOf("left"), humanHandOf("right")], ["leftHand", "rightHand"]);
});
