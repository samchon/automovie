import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareJoint } from "./prepareJoint";

test("keeps an existing record and gives a missing one clinical zero for the bound bone", () => {
  const read = prepareJoint("leftLowerArm");
  const record = { bone: "leftLowerArm" as const, flexion: 30, abduction: null, twist: null };
  assert.equal(read(record), record);
  assert.deepEqual(read(undefined), { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: 0 });
});
