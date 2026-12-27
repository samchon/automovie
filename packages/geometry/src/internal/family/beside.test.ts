import assert from "node:assert/strict";
import { test } from "vitest";

import { beside } from "./beside";
import { familyFinding } from "./familyFinding";

test("keeps earlier warnings through each combination of success and partial failure", (): void => {
  const first = familyFinding("model.attachment", "reference", ["attachment", "id"], "seat", "Missing site", "State the site");
  const next = familyFinding("model.bind", "reference", ["parts", 0], "seat", "Missing part", "State the part");
  const one = { ...first, severity: "warning" as const };
  const two = { ...next, severity: "warning" as const };
  for (const prior of [true, false]) for (const current of [true, false]) {
    const seed = { value: 1, warnings: [one] };
    const answer = { value: 2, warnings: [two] };
    const result = beside(
      prior ? { ...seed, success: true } : { ...seed, success: false, errors: [first] },
      current ? { ...answer, success: true } : { ...answer, success: false, errors: [next] },
    );
    assert.equal(result.success, prior && current);
    assert.equal(result.value, 2);
    assert.deepEqual(result.warnings, [one, two]);
    assert.deepEqual(answer.warnings, [two]);
    if (!result.success)
      assert.deepEqual(result.errors, [...(prior ? [] : [first]), ...(current ? [] : [next])]);
  }
  const clean = { success: true, value: 2 } as const;
  assert.equal(beside(clean, clean), clean);
});
