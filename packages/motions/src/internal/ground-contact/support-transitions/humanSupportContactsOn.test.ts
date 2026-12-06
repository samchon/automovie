import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSupportContactsOn } from "./humanSupportContactsOn";

test("bears the part on the support, naming an inset only when it has one", () => {
  assert.deepEqual(humanSupportContactsOn("hips"), { part: "hips", kind: "bear", target: "on" });
  assert.deepEqual(humanSupportContactsOn("leftHand", 0.02), { part: "leftHand", kind: "bear", target: "on", inset: 0.02 });
});
