import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertSoftWearableAdmission } from "./assertSoftWearableAdmission";

test("admits every slot below the declared ceiling", () => {
  assertSoftWearableAdmission(0, 1);
  assertSoftWearableAdmission(2, 3);
});

test("refuses a slot at or beyond the ceiling", () => {
  assert.throws(() => assertSoftWearableAdmission(1, 1), {
    message:
      "wearable soft subject index 1 exceeds the declared 1-subject budget",
  });
  assert.throws(() => assertSoftWearableAdmission(0, 0), {
    message:
      "wearable soft subject index 0 exceeds the declared 0-subject budget",
  });
});

test("refuses a negative ceiling before a negative slot", () => {
  assert.throws(() => assertSoftWearableAdmission(-1, -1), {
    message: "wearable soft max subjects must be a non-negative integer",
  });
  assert.throws(() => assertSoftWearableAdmission(-1, 2), {
    message: "wearable soft subject index must be a non-negative integer",
  });
});
