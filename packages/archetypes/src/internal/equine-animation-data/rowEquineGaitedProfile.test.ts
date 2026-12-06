import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rowEquineGaitedProfile } from "./rowEquineGaitedProfile";

/** The 1.52 m gaited cohort reduced to the 1.38 m reference by the square root of their heights. */
const REDUCE: number = Math.sqrt(1.52 / 1.38);

describe("rowEquineGaitedProfile", (): void => {
  test("reduces speed, stride and stances to the reference height", (): void => {
    const row = rowEquineGaitedProfile(2.4, 1.8, 0.6, 0.9);
    assert.ok(nclose(row.speed, 2.4 / REDUCE, 1e-12));
    assert.ok(nclose(row.stride, 1.8 / REDUCE, 1e-12));
    assert.ok(nclose(row.hindStance ?? NaN, (1.8 * 0.6) / REDUCE, 1e-12));
    assert.ok(nclose(row.stance, (1.8 * 0.6 * 0.9) / REDUCE, 1e-12));
    assert.equal(row.deviation, 0);
  });

  test("keeps the hind and fore stances in the authored share at any speed", (): void => {
    for (const share of [0.7, 0.85, 1]) {
      const row = rowEquineGaitedProfile(4, 2, 0.5, share);
      assert.ok(nclose(row.stance / (row.hindStance ?? NaN), share, 1e-12));
    }
  });
});
