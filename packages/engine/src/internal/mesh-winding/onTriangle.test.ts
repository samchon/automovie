import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { onTriangle } from "./onTriangle";

// Triangle (0, 0, 0), (1, 0, 0), (0, 1, 0) with its doubled-area normal (0, 0, 1), seen from p.
const seen = (px: number, py: number, pz: number, slack: number = 1e-9): boolean =>
  onTriangle(-px, -py, -pz, 1 - px, -py, -pz, -px, 1 - py, -pz, 0, 0, 1, slack);

describe("onTriangle", () => {
  test("holds inside, on edges and at corners, and fails outside", () => {
    assert.equal(seen(0.25, 0.25, 0), true);
    assert.equal(seen(0.5, 0, 0), true);
    assert.equal(seen(0.5, 0.5, 0), true);
    assert.equal(seen(1, 0, 0), true);
    assert.equal(seen(0.6, 0.6, 0), false);
    assert.equal(seen(-0.1, 0.5, 0), false);
  });

  test("bounds the plane offset and the edge overshoot by the slack", () => {
    assert.equal(seen(0.25, 0.25, 1e-10), true);
    assert.equal(seen(0.25, 0.25, 1e-8), false);
    assert.equal(seen(-1e-10, 0.5, 0), true);
    assert.equal(seen(-1e-8, 0.5, 0), false);
  });
});
