import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cap } from "./cap";

// Quintic smoothstep q(x) = x^3 (10 - 15x + 6x^2) over a span of 4 mm.
const bottom = { pole: 0, near: 4, span: 4 };
const top = { pole: 10, near: 6, span: 4 };

describe("cap", () => {
  test("reads no weight without caps or outside every span", () => {
    const none = { jet: [0, 0, 0], complement: 1, active: false };
    assert.deepEqual(cap([], 3), none);
    assert.deepEqual(cap([bottom, top], 5), none);
    // The near knot itself belongs to the regular side.
    assert.deepEqual(cap([bottom], 4), none);
  });

  test("reads full weight everywhere for a constant cap", () => {
    assert.deepEqual(cap([{ pole: 0, near: null, span: null }], 7), {
      jet: [1, 0, 0],
      complement: 0,
      active: true,
    });
  });

  test("reads the smoothstep weight and its station derivatives by hand", () => {
    // At the pole: weight 1 with zero slope and curvature.
    assert.deepEqual(cap([bottom], 0).jet, [1, -0, -0]);
    // x = 1/4: q = 0.103515625; w' = -30 x^2 (1-x)^2 / 4; w'' = -60 x (1-x)(1-2x) / 16.
    assert.deepEqual(cap([bottom], 1), {
      jet: [0.896484375, -0.263671875, -0.3515625],
      complement: 0.103515625,
      active: true,
    });
    // x = 1/2: half weight, an inflection.
    assert.deepEqual(cap([bottom], 2).jet, [0.5, -0.46875, -0]);
    // x = 3/4 reads the small side from the near end.
    assert.deepEqual(cap([bottom], 3), {
      jet: [0.103515625, -0.263671875, 0.3515625],
      complement: 0.896484375,
      active: true,
    });
  });

  test("mirrors the slope for a top pole", () => {
    assert.deepEqual(cap([bottom, top], 8).jet, [0.5, 0.46875, -0]);
  });
});
