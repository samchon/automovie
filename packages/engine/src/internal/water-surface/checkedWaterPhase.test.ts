import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checkedWaterPhase } from "./checkedWaterPhase";

test("returns every finite phase unchanged, signed zero included", () => {
  for (const angle of [0, -0, Math.PI, -1e300, Number.MAX_VALUE])
    assert.equal(Object.is(checkedWaterPhase(angle), angle), true);
});

test("throws once the accumulated phase overflows or is NaN", () => {
  for (const angle of [Infinity, -Infinity, NaN])
    assert.throws(() => checkedWaterPhase(angle), {
      name: "RangeError",
      message: "The water wave phase is unrepresentable.",
    });
});
