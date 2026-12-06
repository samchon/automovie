import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectorsQuadrupedCarriage } from "./selectorsQuadrupedCarriage";

describe("selectorsQuadrupedCarriage", (): void => {
  test("keeps distinct selectors in their order, and an empty list empty", (): void => {
    assert.deepEqual(selectorsQuadrupedCarriage(["bridle", "leftEar", "breastplate"], "nodding"), [
      "bridle",
      "leftEar",
      "breastplate",
    ]);
    assert.deepEqual(selectorsQuadrupedCarriage([], "noddingContacts"), []);
  });

  test("refuses a selector named twice, naming its list", (): void => {
    assert.throws(
      () => selectorsQuadrupedCarriage(["bit", "reins", "bit"], "noddingContacts"),
      (error: unknown): boolean =>
        error instanceof RangeError && error.message === "Duplicate quadruped noddingContacts selector bit",
    );
  });
});
