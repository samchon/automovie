import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingHasCut } from "./drawingHasCut";

void test("cuts every projection but an elevation", (): void => {
  assert.equal(drawingHasCut("elevation"), false);
  assert.equal(drawingHasCut("plan"), true);
  assert.equal(drawingHasCut("section"), true);
});
