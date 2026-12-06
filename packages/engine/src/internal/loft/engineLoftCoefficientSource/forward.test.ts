import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { forward } from "./forward";

describe("forward", () => {
  test("inverts the root map's station jet", () => {
    // c = sqrt(s): s' = 2 sqrt(s) = 4 and s'' = 2 at s = 4, so c' = 1/4 and
    // c'' = -s'' / s'^3 = -1/32.
    assert.deepEqual(forward({ type: "root", pole: 0, end: "bottom" }, 4), [0.25, -0.03125]);
  });

  test("inverts the angle map's station jet", () => {
    // s' = sqrt(1) sqrt(4) = 2 and s'' = (4 - 1) / 2 at one fifth of [0, 5].
    assert.deepEqual(forward({ type: "angle", bottom: 0, top: 5 }, 1), [0.5, -0.1875]);
  });

  test("reads no jet at a pole or outside the map's domain", () => {
    assert.equal(forward({ type: "root", pole: 0, end: "bottom" }, 0), null);
    assert.equal(forward({ type: "root", pole: 0, end: "bottom" }, -1), null);
    assert.equal(forward({ type: "angle", bottom: 0, top: 5 }, 5), null);
  });
});
