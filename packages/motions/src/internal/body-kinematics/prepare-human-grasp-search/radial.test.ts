import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { radial } from "./radial";

test("removes the component along the line, leaving the perpendicular part", () => {
  const line = { x: 0, y: 2, z: 0 };
  const r = radial({ x: 3, y: 5, z: -1 }, line, 4);
  assert.deepEqual(r, { x: 3, y: 0, z: -1 });
});

test("keeps the vector whole for a degenerate line", () => {
  const from = { x: 1, y: 2, z: 3 };
  assert.equal(radial(from, { x: 0, y: 0, z: 0 }, 0), from);
});
