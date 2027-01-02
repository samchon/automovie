import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAPTURE_ADULT_AGE } from "../../../executable/capture/HUMAN_CAPTURE_ADULT_AGE";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import * as abdominalSubjectsModule from "./abdominalSubjects";
import * as castHeadsModule from "./castHeads";

test("the head comparison covers every cast member while adult-only surveys omit minors", (): void => {
  const heads = castHeadsModule.subjects();
  assert.deepEqual(Object.keys(heads), Object.keys(HUMAN_CAST).map((name) => `${name}@head`));
  const surveys = abdominalSubjectsModule.subjects();
  let minors: number = 0;
  let adults: number = 0;
  for (const [name, { parameters: { body: { ageYears } } }] of Object.entries(HUMAN_CAST)) {
    assert.ok(ageYears !== undefined, name);
    const adult: boolean = ageYears >= HUMAN_CAPTURE_ADULT_AGE;
    if (adult) ++adults;
    else ++minors;
    assert.equal(Object.hasOwn(surveys, `${name}.abdomen@survey`), adult, name);
    assert.equal(Object.hasOwn(surveys, `${name}.edges@pose-matrix`), adult, name);
  }
  assert.ok(adults > 0 && minors > 0);
});
