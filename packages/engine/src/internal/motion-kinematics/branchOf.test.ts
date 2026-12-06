import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import { branchOf } from "./branchOf";

function at(count: number): IPrepared {
  return { branches: Array.from({ length: count }, () => ({})) } as never;
}

describe("branchOf", () => {
  test("rounds the asked branch to the nearest whole branch", () => {
    assert.equal(branchOf(at(2), 0.4), 0);
    assert.equal(branchOf(at(2), 0.6), 1);
    assert.equal(branchOf(at(2), 1), 1);
  });

  test("clamps below zero and above the last branch the target has", () => {
    assert.equal(branchOf(at(2), -3), 0);
    assert.equal(branchOf(at(2), 7), 1);
    assert.equal(branchOf(at(1), 1), 0);
  });
});
