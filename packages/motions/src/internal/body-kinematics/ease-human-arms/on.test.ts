import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { on } from "./on";

test("holds only the bones of a settling side's arm and hand", () => {
  const settling = on({ sides: { left: true }, joints: {} });
  assert.deepEqual(["leftUpperArm", "leftIndexDistal", "rightHand", "neck", "leftUpperLeg"].map((bone) => settling(bone as never)), [true, true, false, false, false]);
  assert.equal(on({ sides: {}, joints: {} })("leftHand"), false);
});
