import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { horizontal } from "./horizontal";

test("lies at the world height with u = +X and v = +Z", () => {
  assert.deepEqual(horizontal(250), { origin: [0, 250, 0], u: [1, 0, 0], v: [0, 0, 1] });
  assert.deepEqual(horizontal(-3), { origin: [0, -3, 0], u: [1, 0, 0], v: [0, 0, 1] });
});
