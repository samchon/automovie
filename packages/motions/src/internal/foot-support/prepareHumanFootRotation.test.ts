import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { HumanFootRotation } from "./HumanFootRotation";
import { prepareHumanFootRotation } from "./prepareHumanFootRotation";

test("turns the foot to the same attitude as the one-shot rotation, its heading and roll prepared once", () => {
  const rotate = prepareHumanFootRotation(-40, 6);
  for (const pitch of [-30, 0, 25, 120]) assert.ok(qclose(rotate(pitch), HumanFootRotation(-40, pitch, 6), 1e-15), String(pitch));
});
