import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanSurveyInput } from "./readHumanSurveyInput";

test("external surveys keep their order and replace the whole face at the head boundary", (): void => {
  const { params: original } = readHumanSurveyInput("capture:m-average", []);
  const { face } = readHumanSurveyInput("example:synthetic", []).params.head;
  const sources = [{ human: original }, { capture: "m-average", override: { head: { face } } }];
  assert.equal(readHumanSurveyInput("file:1", sources).params, original);
  const { params: changed } = readHumanSurveyInput("file:2", sources);
  assert.equal(changed.head.face, face);
  assert.deepEqual(changed.head, { ...original.head, face });
  assert.equal(changed.body, original.body);
  assert.throws(() => readHumanSurveyInput("file:3", sources), RangeError);
});

test("an inferred measurement is absent from the original survey", (): void => {
  const { source, params, record } = readHumanSurveyInput("file:1", [{ record: { sex: "female", measures: { stature: 1620 } } }]);
  assert.equal(source, "record");
  assert.equal(record?.measures?.stature, 1620);
  assert.equal(record?.measures?.waistCircumference, undefined);
  assert.ok(params.body.anatomy.waistCircumference);
});
