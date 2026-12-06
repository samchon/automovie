import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IVariable } from "./IVariable";
import { placeOf } from "./placeOf";

const variables: IVariable[] = [
  { digit: 3, axis: "flexion" },
  { digit: 3, axis: "abduction" },
  { digit: 5, axis: "flexion" },
];

test("finds a free joint axis at its place among the variables", () => {
  assert.equal(placeOf(variables, 3, "flexion"), 0);
  assert.equal(placeOf(variables, 3, "abduction"), 1);
  assert.equal(placeOf(variables, 5, "flexion"), 2);
});

test("reads -1 for an axis that is not free on that joint", () => {
  assert.equal(placeOf(variables, 5, "abduction"), -1);
  assert.equal(placeOf(variables, 4, "flexion"), -1);
  assert.equal(placeOf([], 3, "flexion"), -1);
});
