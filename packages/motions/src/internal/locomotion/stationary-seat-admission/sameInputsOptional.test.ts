import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameInputsOptional } from "./sameInputsOptional";

describe("sameInputsOptional", () => {
  const equal = (p: number, q: number): boolean => Object.is(p, q);

  test("compares two present values by the given equality", () => {
    assert.equal(sameInputsOptional(1, 1, equal), true);
    assert.equal(sameInputsOptional(0, -0, equal), false);
  });

  test("matches two absent values and tells an absent one from a present one", () => {
    assert.equal(sameInputsOptional<number>(undefined, undefined, equal), true);
    assert.equal(sameInputsOptional(undefined, 0, equal), false);
    assert.equal(sameInputsOptional(0, undefined, equal), false);
  });
});
