import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { growthFoalArchetype } from "./growthFoalArchetype";

describe("growthFoalArchetype", (): void => {
  test("starts a newborn at 0.6 of mature height with 0.85 distal limbs", (): void => {
    const birth = growthFoalArchetype(0);
    assert.equal(birth.withers, 0.6);
    assert.equal(birth.distal, 0.85);
    assert.ok(nclose(birth.trunk, 0.54, 1e-15));
  });

  test("reaches 0.84 of mature height and adult distal share at six-month weaning", (): void => {
    const weaned = growthFoalArchetype(183);
    assert.ok(nclose(weaned.withers, 0.84, 1e-15));
    assert.ok(nclose(weaned.distal, 1 / 1.06, 1e-15));
    assert.ok(nclose(weaned.trunk, 0.9 * 0.84, 1e-15));
  });

  test("grows linearly between", (): void => {
    const half = growthFoalArchetype(91.5);
    assert.ok(nclose(half.withers, 0.72, 1e-15));
    assert.ok(nclose(half.distal, (0.85 + 1 / 1.06) / 2, 1e-15));
  });
});
