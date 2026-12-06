import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { declaresSoftBodyState } from "./declaresSoftBodyState";

const states = [
  { id: "open", anchors: [] },
  { id: "drawn", anchors: [] },
];

test("declares no state for every domain", () => {
  assert.equal(declaresSoftBodyState({ states: [] }, null), true);
  assert.equal(declaresSoftBodyState({ states }, null), true);
});

test("declares exactly the named states, matched case-sensitively", () => {
  assert.equal(declaresSoftBodyState({ states }, "open"), true);
  assert.equal(declaresSoftBodyState({ states }, "drawn"), true);
  assert.equal(declaresSoftBodyState({ states }, "Open"), false);
  assert.equal(declaresSoftBodyState({ states: [] }, "open"), false);
});
