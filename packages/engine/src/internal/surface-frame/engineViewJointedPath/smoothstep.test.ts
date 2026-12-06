import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { smoothstep } from "./smoothstep";

test("is the quintic 6x⁵ − 15x⁴ + 10x³ on the unit span", () => {
  assert.equal(smoothstep(0), 0);
  assert.equal(smoothstep(1), 1);
  assert.equal(smoothstep(0.5), 0.5);
  // 0.25³ · (10 − 0.25 · 13.5) = 0.015625 · 6.625.
  assert.equal(smoothstep(0.25), 0.103515625);
  assert.equal(smoothstep(0.75), 1 - 0.103515625);
});

test("is constant outside its closed unit span", () => {
  assert.equal(smoothstep(-2), 0);
  assert.equal(smoothstep(3), 1);
});
