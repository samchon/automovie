import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFlatCubicTrack } from "./prepareFlatCubicTrack";

describe("prepareFlatCubicTrack", () => {
  test("meets the value keys and their mean at u = 1/2 with zero tangents", () => {
    // Keys [in, value, out]: 2 then 6, flat tangents.
    const read = prepareFlatCubicTrack([0, 2, 0, 0, 6, 0], [1], 1, false);
    assert.deepEqual(read(0, 0), [2]);
    assert.deepEqual(read(1, 0), [6]);
    assert.deepEqual(read(0.5, 0), [4]);
  });

  test("scales the left out-tangent by the segment's span", () => {
    // h10(u) = u^3 - 2u^2 + u is 1/8 at u = 1/2; span 2 and slope 1 give 1/4.
    const read = prepareFlatCubicTrack([0, 0, 1, 0, 0, 0], [2], 1, false);
    assert.deepEqual(read(0.5, 0), [0.25]);
  });

  test("returns a unit rotation", () => {
    const q: number[] = prepareFlatCubicTrack(
      [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
      [1],
      4,
      true,
    )(0.5, 0);
    assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-15);
  });
});
