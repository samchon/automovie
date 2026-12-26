import assert from "node:assert/strict";
import { test } from "vitest";

import { humanHipHeightsOf } from "./humanHipHeightsOf";

test("the crotch stands on the ankle and the high hip half-way from the seat to the waist", (): void => {
  assert.deepEqual(humanHipHeightsOf(66, { inseam: 700, buttockHeight: 830, waistHeight: 1050 }), { crotch: 766, seat: 830, highHip: 940, waist: 1050 });
});

test("a missing height leaves the levels open", (): void => {
  const whole = { inseam: 700, buttockHeight: 830, waistHeight: 1050 };
  for (const name of ["inseam", "buttockHeight", "waistHeight"] as const)
    assert.equal(humanHipHeightsOf(66, { ...whole, [name]: undefined }), null, name);
});
