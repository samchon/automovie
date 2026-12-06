import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cutBoundaryFault } from "./cutBoundaryFault";

describe("cutBoundaryFault", (): void => {
  test("keeps an error's message", (): void => {
    assert.deepEqual(cutBoundaryFault(new RangeError("bad clip")), {
      success: false,
      fault: "bad clip",
    });
  });

  test("converts any other thrown value to its string", (): void => {
    assert.deepEqual(cutBoundaryFault(42), { success: false, fault: "42" });
  });
});
