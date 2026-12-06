import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizeBalance } from "./normalizeBalance";

describe("normalizeBalance", () => {
  test("reads no balance from an absent or false selection", () => {
    assert.equal(normalizeBalance(undefined), undefined);
    assert.equal(normalizeBalance(false), undefined);
  });

  test("reads true as balance over the feet", () => {
    assert.deepEqual(normalizeBalance(true), { type: "feet" });
  });

  test("tags an untagged part selection and keeps a tagged one", () => {
    const parts: readonly RegExp[] = [/Foot$/, /Knee$/];
    assert.deepEqual(normalizeBalance({ parts }), { type: "parts", parts });
    const tagged = { type: "parts", parts } as const;
    assert.equal(normalizeBalance(tagged), tagged);
  });
});
