import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { integerIndices } from "./integerIndices";

describe("integerIndices", (): void => {
  test("admits an omitted list, an empty list and a list of inventory members in any order", (): void => {
    assert.doesNotThrow(() => integerIndices(undefined, 3, "children"));
    assert.doesNotThrow(() => integerIndices([], 0, "children"));
    assert.doesNotThrow(() => integerIndices([2, 0], 3, "children"));
  });

  test("names the first member that does not resolve", (): void => {
    assert.throws(() => integerIndices([0, 3, -1], 3, "children"), {
      message: "children[1] does not resolve inside its declared inventory.",
    });
    assert.throws(() => integerIndices([0, undefined], 3, "children"), {
      message: "children[1] does not resolve inside its declared inventory.",
    });
  });

  test("refuses an explicit list of the wrong shape", (): void => {
    assert.throws(() => integerIndices(null, 3, "children"), { message: "children must be an array." });
  });
});
