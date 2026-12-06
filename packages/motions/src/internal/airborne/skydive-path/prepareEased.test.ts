import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareEased } from "./prepareEased";

test("covers the mean of both speeds over a whole easing", () => {
  // The minimum-jerk speed profile is symmetric, so its integral is the mean.
  assert.equal(prepareEased(50, 10)(0), 0);
  assert.ok(Math.abs(prepareEased(50, 10)(1) - 30) <= 1e-12);
  assert.ok(Math.abs(prepareEased(50, 10)(2) - 30) <= 1e-12);
});

test("starts at the first speed and ends at the second, with no step", () => {
  const share = prepareEased(50, 10);
  const h: number = 1e-6;
  assert.ok(Math.abs(share(h) / h - 50) <= 1e-3);
  assert.ok(Math.abs((share(1) - share(1 - h)) / h - 10) <= 1e-3);
});
