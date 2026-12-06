import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { articulationReference } from "./articulationReference";

describe("articulationReference", (): void => {
  test("builds an unresolved reference input", (): void => {
    assert.deepEqual(articulationReference("door", 0.5), { success: false, kind: "reference", id: "door", travel: 0.5 });
  });
});
