import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { magnitude } from "./magnitude";

test("reads a point's largest coordinate size", (): void => {
  assert.equal(magnitude({ x: 0, y: 0, z: 0 }), 0);
  assert.equal(magnitude({ x: -3, y: 2, z: 1 }), 3);
  assert.equal(magnitude({ x: 0.5, y: -0.25, z: -7 }), 7);
  assert.ok(Number.isNaN(magnitude({ x: Number.NaN, y: 1, z: 0 })));
});
