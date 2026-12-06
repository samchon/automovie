import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameMount } from "./sameMount";

describe("sameMount", (): void => {
  const prior = { parent: "horse", bone: "spine" as const };
  test("the same parent and bone persist", (): void => {
    assert.equal(sameMount(prior, { parent: "horse", bone: "spine" as const }), true);
  });
  test("a dropped, re-parented or re-boned mount does not", (): void => {
    assert.equal(sameMount(prior, null), false);
    assert.equal(sameMount(prior, { parent: "cart", bone: "spine" }), false);
    assert.equal(sameMount(prior, { parent: "horse", bone: "hips" }), false);
  });
});
