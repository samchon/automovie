import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { conjugate } from "./conjugate";

describe("conjugate", () => {
  test("negates the vector part and keeps the scalar", () => {
    assert.deepEqual(conjugate({ x: 0.1, y: -0.2, z: 0.3, w: 0.9 }), { x: -0.1, y: 0.2, z: -0.3, w: 0.9 });
  });

  test("is its own inverse", () => {
    const q = { x: 0.5, y: 0.5, z: -0.5, w: 0.5 };
    assert.deepEqual(conjugate(conjugate(q)), q);
  });
});
