import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwivelReadingBounds } from "./prepareSwivelReadingBounds";

// The sinusoid a + b cos s + c sin s at swivel s, degrees.
function value(f: IAutoMovieSwivelArcs.ISinusoid, degrees: number): number {
  const s: number = (degrees * Math.PI) / 180;
  return f.a + f.b * Math.cos(s) + f.c * Math.sin(s);
}

// A bound set admits a swivel where no bound is positive.
function admits(bounds: IAutoMovieSwivelArcs.ISinusoid[], degrees: number): boolean {
  return bounds.every((f: IAutoMovieSwivelArcs.ISinusoid): boolean => value(f, degrees) <= 1e-12);
}

const X: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 1, c: 0 };
const Y: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 0, c: 1 };

describe("prepareSwivelReadingBounds", () => {
  test("bounds a middle reading's sine", () => {
    const bounds = prepareSwivelReadingBounds([-30, 60], false)({ type: "middle", sine: Y });
    for (const [degrees, admitted] of [[0, true], [-40, false], [80, false]] as const)
      assert.equal(admits(bounds, degrees), admitted, `swivel ${degrees}`);
  });

  test("bounds an outer reading on the side of its turn", () => {
    const read = prepareSwivelReadingBounds([-20, 40], false);
    const straight = read({ type: "outer", x: X, y: Y, turn: 1 });
    const mirrored = read({ type: "outer", x: X, y: Y, turn: -1 });
    assert.equal(admits(straight, 30), true);
    assert.equal(admits(straight, -30), false);
    assert.equal(admits(mirrored, -30), true);
    assert.equal(admits(mirrored, 30), false);
  });

  test("bounds nothing for a full turn of range", () => {
    assert.deepEqual(prepareSwivelReadingBounds([-180, 180], false)({ type: "middle", sine: Y }), []);
  });
});
