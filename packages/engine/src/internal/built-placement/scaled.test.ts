import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scaled } from "./scaled";

test("scales each axis by its own factor", () => {
  assert.deepEqual(scaled({ x: 1, y: -2, z: 3 }, { x: 2, y: 3, z: 0.5 }), { x: 2, y: -6, z: 1.5 });
});
