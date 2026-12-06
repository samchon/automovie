import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSamePole } from "./prepareSamePole";

describe("prepareSamePole", () => {
  const root = { x: 0, y: 1, z: 0 };
  const hint = { x: 0, y: 0.5, z: 1 };
  const point = { x: 0, y: 0, z: 0 };

  test("keeps a knee on the hint's side of the root-to-target axis", () => {
    const same = prepareSamePole(root, hint)(point);
    assert.equal(same({ x: 0.1, y: 0.5, z: 0.3 }), true);
    assert.equal(same({ x: 0.1, y: 0.5, z: -0.3 }), false);
  });

  test("ignores the knee's height along the axis", () => {
    const same = prepareSamePole(root, hint)(point);
    assert.equal(same({ x: 0, y: 9, z: 0.01 }), true);
  });

  test("accepts every knee when the hint lies on the axis", () => {
    const same = prepareSamePole(root, { x: 0, y: -4, z: 0 })(point);
    assert.equal(same({ x: 0, y: 0.5, z: -1 }), true);
  });
});
