import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftIdentity } from "./validateSoftIdentity";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return { out: { push: (...args): void => void pushed.push(args) }, pushed };
}

test("reports an id one earlier sibling already holds", () => {
  const { out, pushed } = sink();
  validateSoftIdentity(out, "$input.colliders[2]", "collider", "rail", [
    "floor",
    "rail",
  ]);
  assert.deepEqual(pushed, [
    [
      "type",
      "$input.colliders[2].id",
      'collider id "rail" is duplicated',
      "rail",
    ],
  ]);
});

test("admits an id no earlier sibling holds, the first included", () => {
  const { out, pushed } = sink();
  validateSoftIdentity(out, "$input.colliders[0]", "collider", "rail", []);
  validateSoftIdentity(out, "$input.colliders[1]", "collider", "Rail", [
    "rail",
  ]);
  assert.deepEqual(pushed, []);
});
