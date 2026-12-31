import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAPTURE_ADULT_AGE } from "../../../executable/capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { subjects } from "./castHeads";

test("the head comparison offers one prepared head per cast member across the coverage boundary", (): void => {
  assert.equal(HUMAN_CAPTURE_ADULT_AGE, 18);
  const adults: string[] = [];
  const minors: string[] = [];
  for (const [name, { parameters: { body: { ageYears } } }] of Object.entries(HUMAN_CAST)) {
    assert.ok(ageYears !== undefined, name);
    (ageYears >= 18 ? adults : minors).push(name);
  }
  assert.ok(adults.length > 0);
  assert.deepEqual(minors.map((name) => HUMAN_CAST[name]!.parameters.body.ageYears), [8, 10, 14, 16]);
  const offered = subjects();
  assert.deepEqual(Object.keys(offered), Object.keys(HUMAN_CAST).map((name) => `${name}@head`));
});
