import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { dormandPrinceErrorRatio } from "./dormandPrinceErrorRatio";

describe("dormandPrinceErrorRatio", (): void => {
  test("squares the error over its scale, as DOPRI5's RMS norm sums", (): void => {
    assert.equal(dormandPrinceErrorRatio(3, 2), 2.25);
    assert.equal(dormandPrinceErrorRatio(-3, 2), 2.25);
  });

  test("keeps a zero error zero even against a zero scale", (): void => {
    assert.equal(dormandPrinceErrorRatio(0, 0), 0);
  });
});
