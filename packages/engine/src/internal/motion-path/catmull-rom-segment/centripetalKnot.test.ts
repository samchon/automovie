import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { centripetalKnot } from "./centripetalKnot";

describe("centripetalKnot", () => {
  test("is the square root of the chord, α = 1/2 (three.js CatmullRomCurve3 centripetal)", () => {
    assert.equal(centripetalKnot({ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 0 }), Math.sqrt(5));
    assert.equal(centripetalKnot({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 5 }), 2);
  });

  test("is symmetric and zero for coincident points", () => {
    const a = { x: 0.3, y: -2, z: 1 };
    const b = { x: 4, y: 0.5, z: -1 };
    assert.equal(centripetalKnot(a, b), centripetalKnot(b, a));
    assert.equal(centripetalKnot(a, a), 0);
  });
});
