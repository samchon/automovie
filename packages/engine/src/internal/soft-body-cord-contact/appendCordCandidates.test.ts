import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { appendCordCandidates } from "./appendCordCandidates";

test("appends a sorted bucket's eligible suffix, last first", () => {
  const candidates: number[] = [2];
  appendCordCandidates([1, 4, 6, 9], 5, candidates);
  assert.deepEqual(candidates, [2, 9, 6]);
});

test("appends a whole bucket or nothing at the extremes", () => {
  const candidates: number[] = [];
  appendCordCandidates([3, 4], 3, candidates);
  appendCordCandidates([0, 1], 2, candidates);
  appendCordCandidates([], 0, candidates);
  assert.deepEqual(candidates, [4, 3]);
});
