import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createArchetypeBand } from "./createArchetypeBand";

describe("authored band", (): void => {
  test("preserves fixed values and omits an unmarked estimate", (): void => {
    const first = createArchetypeBand("kg", 2, 2, "scale", true);
    assert.deepEqual(first, {
      minimum: 2,
      maximum: 2,
      unit: "kg",
      source: "scale",
      provisional: true,
    });
    first.minimum = 0;
    assert.deepEqual(createArchetypeBand("kg", 2, 2, "scale", false), {
      minimum: 2,
      maximum: 2,
      unit: "kg",
      source: "scale",
    });
  });

  test("admits an open upper end and refuses reversed bounds", (): void => {
    assert.equal(
      createArchetypeBand("m", 0, Infinity, "clearance").maximum,
      Infinity,
    );
    assert.throws(
      () => createArchetypeBand("m", 3, 2, "reversed ruler"),
      /3 to 2 \(reversed ruler\)/,
    );
  });
});
