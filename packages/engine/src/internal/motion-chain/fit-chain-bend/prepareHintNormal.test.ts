import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHintNormal } from "./prepareHintNormal";

describe("prepareHintNormal", () => {
  const root = { x: 0, y: 1, z: 0 };

  test("crosses the axis with the hint's part across it", () => {
    const read = prepareHintNormal(root, { x: 0, y: 0.5, z: 2 });
    // axis -y, across +z: -y x z = -x.
    assert.ok(vclose(read({ x: 0, y: 0, z: 0 })!, { x: -1, y: 0, z: 0 }, 1e-15));
  });

  test("gives no plane for a hint on the axis or a target at the root", () => {
    assert.equal(prepareHintNormal(root, { x: 0, y: 3, z: 0 })({ x: 0, y: 0, z: 0 }), undefined);
    assert.equal(prepareHintNormal(root, { x: 1, y: 0, z: 0 })(root), undefined);
  });
});
