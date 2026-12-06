import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normal } from "./normal";

test("is v × u, up for the horizontal frame", () => {
  assert.deepEqual(normal({ origin: [0, 3, 0], u: [1, 0, 0], v: [0, 0, 1] }), [0, 1, 0]);
  // u = +Y, v = +X: v × u = +Z.
  assert.deepEqual(normal({ origin: [0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] }), [0, 0, 1]);
});
