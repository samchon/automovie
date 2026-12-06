import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { mirrored } from "./mirrored";

test("lists the two points the offset reaches on either side of the origin, flat", () => {
  assert.deepEqual(mirrored({ x: 1, y: 2, z: 3 }, { x: 0.5, y: -1, z: 0 }), [1.5, 1, 3, 0.5, 3, 3]);
});
