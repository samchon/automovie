import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSegmentLength } from "./validateSegmentLength";

describe("validateSegmentLength", (): void => {
  test("admits a positive length", (): void => {
    assert.doesNotThrow((): void => validateSegmentLength("lower", 0.3));
  });

  test("refuses zero and negative lengths, naming the segment", (): void => {
    assert.throws((): void => validateSegmentLength("upper", 0), /upper length must be > 0, but was 0/);
    assert.throws((): void => validateSegmentLength("lower", -1), /lower length must be > 0, but was -1/);
  });
});
