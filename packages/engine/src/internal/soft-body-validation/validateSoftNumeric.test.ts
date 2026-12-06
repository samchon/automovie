import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftNumeric } from "./validateSoftNumeric";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return { out: { push: (...args): void => void pushed.push(args) }, pushed };
}

test("refuses the minimum of an open lower bound and admits above it", () => {
  const { out, pushed } = sink();
  validateSoftNumeric(out, "$input.dt", "fixed step", 0, 0, true, Infinity);
  validateSoftNumeric(out, "$input.dt", "fixed step", -0, 0, true, Infinity);
  validateSoftNumeric(out, "$input.dt", "fixed step", 5e-324, 0, true, 1);
  assert.deepEqual(pushed, [
    ["range", "$input.dt", "fixed step must be within (0, Infinity]", 0],
    ["range", "$input.dt", "fixed step must be within (0, Infinity]", -0],
  ]);
});

test("admits the minimum of a closed lower bound and refuses below it", () => {
  const { out, pushed } = sink();
  validateSoftNumeric(out, "$input.drag", "drag", 0, 0, false, Infinity);
  validateSoftNumeric(out, "$input.drag", "drag", -1e-300, 0, false, 1);
  assert.deepEqual(pushed, [
    ["range", "$input.drag", "drag must be within [0, 1]", -1e-300],
  ]);
});

test("admits the maximum and refuses beyond it", () => {
  const { out, pushed } = sink();
  validateSoftNumeric(out, "$input.k", "stiffness", 1, 0, false, 1);
  validateSoftNumeric(out, "$input.k", "stiffness", 1.5, 0, false, 1);
  assert.deepEqual(pushed, [
    ["range", "$input.k", "stiffness must be within [0, 1]", 1.5],
  ]);
});
