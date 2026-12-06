import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { cosine } from "./cosine";

describe("cosine", () => {
  test("reads the cosine of degrees", () => {
    assert.equal(cosine(0), 1);
    assert.ok(nclose(cosine(60), 0.5, 1e-15));
    assert.ok(nclose(cosine(-180), -1, 1e-15));
  });
});
