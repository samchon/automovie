import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { custodyHaulLean } from "./custodyHaulLean";

describe("custodyHaulLean", () => {
  const measure = { waistHeight: 1.0, shoulderHeight: 1.4 };

  test("interpolates Lett & McGill push/pull angles across waist-to-shoulder height, clamping outside and negating pulls", () => {
    // Push moderate: waist = 14.3, shoulder = 17.4 -> midpoint (1.2 m) = 15.85 deg.
    assert.ok(nclose(custodyHaulLean(measure, { way: "push", load: "moderate", height: 1.0 }), 14.3, 1e-12));
    assert.ok(nclose(custodyHaulLean(measure, { way: "push", load: "moderate", height: 1.2 }), 15.85, 1e-12));
    assert.ok(nclose(custodyHaulLean(measure, { way: "push", load: "moderate", height: 1.4 }), 17.4, 1e-12));
    // Clamped below waist and above shoulder.
    assert.ok(nclose(custodyHaulLean(measure, { way: "push", load: "heavy", height: 0.5 }), 18.7, 1e-12));
    assert.ok(nclose(custodyHaulLean(measure, { way: "push", load: "heavy", height: 2.0 }), 25.1, 1e-12));
    // Pull heavy: waist = -17.7, shoulder = -21.8 -> midpoint = -19.75 deg.
    assert.ok(nclose(custodyHaulLean(measure, { way: "pull", load: "heavy", height: 1.2 }), -19.75, 1e-12));
  });
});
