
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { swivelProposal } from "./swivelProposal";

describe("swivelProposal", () => {
  test("proposes a legal candidate's deviation", () => {
    assert.equal(swivelProposal({ overshoot: 0, deviation: 3 }), 3);
  });

  test("proposes a legal candidate's exact deviation where it has one", () => {
    assert.equal(swivelProposal({ overshoot: 0, deviation: 3, exact: () => 2.5 }), 2.5);
  });

  test("proposes past every legal value by its overshoot", () => {
    assert.equal(swivelProposal({ overshoot: 4, deviation: 3 }), 1e9 + 4);
    assert.equal(swivelProposal({ overshoot: 0, deviation: 3, positive: () => true }), 1e9);
  });
});
