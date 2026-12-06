import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareBound } from "./prepareBound";

const circle = (r: number) => (s: number) => ({
  x: r * Math.cos((s * Math.PI) / 180),
  y: r * Math.sin((s * Math.PI) / 180),
  z: 0,
});
const ROUNDING = 1e-12;

describe("prepareBound", () => {
  const side = { x: 0, y: 1, z: 0 };

  test("is zero, less rounding, over an interval holding the pole", () => {
    // The side's pole is at 90 degrees; 2 (1 - 1) clamps at zero.
    assert.equal(prepareBound(side)(circle(1))(0, 120), 0);
    assert.equal(prepareBound(side)(circle(1))(400, 460), 0);
  });

  test("is twice one minus the nearer end's cosine away from the pole", () => {
    const bound = prepareBound(side)(circle(1))(180, 210);
    // Nearer end 180, 90 degrees from the pole: 2 (1 - 0).
    assert.ok(nclose(bound, 2 - ROUNDING, 1e-15));
  });

  test("scales by the offset below the sided reach", () => {
    // off = SIDED / 2 halves the weight.
    const bound = prepareBound(side)(circle(5e-4))(270, 270);
    assert.ok(nclose(bound, 2 - ROUNDING, 1e-12));
    const quarter = prepareBound(side)(circle(5e-4))(180, 180);
    assert.ok(nclose(quarter, 1 - ROUNDING, 1e-12));
  });

  test("is zero for a straight limb", () => {
    assert.equal(prepareBound(side)(circle(0))(180, 200), 0);
  });
});
