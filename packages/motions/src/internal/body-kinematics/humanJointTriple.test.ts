import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanJointTriple } from "./humanJointTriple";

test("reads flexion, abduction and twist in that order", () => {
  assert.deepEqual(humanJointTriple({ bone: "neck", flexion: 10, abduction: -5, twist: 2.5 }), [10, -5, 2.5]);
});

test("reads an unset angle and a missing record as clinical zero, keeping a signed zero", () => {
  assert.deepEqual(humanJointTriple({ bone: "neck", flexion: null, abduction: 7, twist: null }), [0, 7, 0]);
  assert.deepEqual(humanJointTriple(undefined), [0, 0, 0]);
  assert.ok(Object.is(humanJointTriple({ bone: "neck", flexion: -0, abduction: null, twist: null })[0], -0));
});
