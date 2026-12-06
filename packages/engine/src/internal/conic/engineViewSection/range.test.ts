import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { range } from "./range";

const E: number = Math.SQRT2 - 1;

test("brackets the circle between its inscribed rhombus and its square", (): void => {
  const reach = range({ extents: [1, 1, 1, 1] })!;
  assert.ok(reach.shoulder[0] < E && E < reach.shoulder[1]);
  assert.ok(4 * Math.SQRT2 < reach.girth[0] && reach.girth[0] < 2 * Math.PI);
  assert.ok(2 * Math.PI < reach.girth[1] && reach.girth[1] < 8);
});
