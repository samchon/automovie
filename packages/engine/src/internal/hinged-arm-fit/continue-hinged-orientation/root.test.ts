import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { root } from "./root";

const pose = { skeleton: "humanoid", root: null, joints: [] };

describe("root", () => {
  test("copies the rooted facts of a result", () => {
    const rooted = { branch: 1, swivel: -0, proposals: 4, trials: 2, accepted: 1 };
    const copied = root({ pose, seed: null, rooted });
    assert.deepEqual(copied, rooted);
    assert.notEqual(copied, rooted);
    assert.ok(Object.is(copied!.swivel, -0));
  });

  test("reads nothing from an unrooted result", () => {
    assert.equal(root({ pose, seed: null }), undefined);
  });
});
