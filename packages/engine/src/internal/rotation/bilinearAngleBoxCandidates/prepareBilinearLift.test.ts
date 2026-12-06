import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBilinearLift } from "./prepareBilinearLift";

describe("prepareBilinearLift", () => {
  test("lifts an angle in a narrow range to the turn nearest the anchor", () => {
    const lift = prepareBilinearLift({ min: -90, max: 90 });
    assert.equal(lift(0)(370), 10);
    // 80 - (-280) = 360: one turn up.
    assert.equal(lift(80)(-280), 80);
  });

  test("misses when the nearest turn in a narrow range falls outside", () => {
    // 200 - 360 = -160 lies outside [-90, 90].
    assert.equal(prepareBilinearLift({ min: -90, max: 90 })(0)(200), null);
  });

  test("keeps an inside angle that needs no turn in a wide range", () => {
    assert.equal(prepareBilinearLift({ min: -180, max: 180 })(0)(100), 100);
  });

  test("moves a wide-range angle onto its nearest inside alias", () => {
    const lift = prepareBilinearLift({ min: -180, max: 180 });
    assert.equal(lift(0)(370), 10);
    // The anchor turns -170 to 190, whose inside alias is -170 again.
    assert.equal(lift(170)(-170), -170);
  });

  test("misses when no alias of a wide-range angle is inside", () => {
    // [0, 270]: the aliases -60 and 300 both fall outside.
    assert.equal(prepareBilinearLift({ min: 0, max: 270 })(0)(300), null);
  });

  test("refuses an alias index beyond the safe integers", () => {
    // (1e20 - 5) / 360 exceeds Number.MAX_SAFE_INTEGER.
    assert.equal(prepareBilinearLift({ min: 0, max: 1e20 })(0)(5), undefined);
  });
});
