import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { furnishingRectRange } from "./furnishingRectRange";

describe("furnishingRectRange", (): void => {
  test("records an inclusive metre range with its ends as given", (): void => {
    assert.deepEqual(furnishingRectRange(-1.5, 2.25), { kind: "range", minimum: -1.5, maximum: 2.25, unit: "m" });
  });

  test("keeps a single admitted value as an empty-width range", (): void => {
    assert.deepEqual(furnishingRectRange(0.4, 0.4), { kind: "range", minimum: 0.4, maximum: 0.4, unit: "m" });
  });
});
