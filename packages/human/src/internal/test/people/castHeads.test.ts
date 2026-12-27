import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAPTURE_ADULT_AGE } from "../../../executable/capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { subjects } from "./castHeads";

test("the head comparison offers exactly one head per adult cast member and excludes all minors", (): void => {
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
  assert.deepEqual(Object.keys(offered), adults.map((name) => `${name}@head`));
  for (const minor of minors)
    assert.deepEqual(Object.keys(offered).filter((id) => id.split("@")[0] === minor), [], minor);
});
