import { assert, test } from "../../../../../test/src/support/unit";

import { humanChannelBit } from "./humanChannelBit";

test("gives each channel the bit of its place, root first and the right arm last", () => {
  assert.equal(humanChannelBit("root"), 1);
  assert.equal(humanChannelBit("trunk"), 2);
  assert.equal(humanChannelBit("leftLeg"), 8);
  assert.equal(humanChannelBit("rightArm"), 256);
});
