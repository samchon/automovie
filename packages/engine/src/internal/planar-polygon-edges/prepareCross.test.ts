import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCross } from "./prepareCross";

describe("prepareCross", () => {
  test("gives the z-component of (a - o) x (b - o)", () => {
    const cross = prepareCross({ x: 0, y: 0 }, { x: 1, y: 0 });
    assert.equal(cross({ x: 0, y: 1 }), 1);
    assert.equal(cross({ x: 0, y: -1 }), -1);
    assert.equal(cross({ x: 2, y: 0 }), 0);
  });

  test("measures from the bound origin", () => {
    // (1, 0) x (0, 2) = 2.
    assert.equal(prepareCross({ x: 1, y: 1 }, { x: 2, y: 1 })({ x: 1, y: 3 }), 2);
  });

  test("changes sign when a and b swap", () => {
    const o = { x: 0.5, y: -1 };
    const a = { x: 3, y: 2 };
    const b = { x: -2, y: 4 };
    assert.equal(prepareCross(o, a)(b), -prepareCross(o, b)(a));
  });
});
