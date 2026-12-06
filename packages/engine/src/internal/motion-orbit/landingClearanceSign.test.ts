import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { landingClearanceSign } from "./landingClearanceSign";

describe("landingClearanceSign", () => {
  test("clears a quotient b1 + b3 u² + b4 u³ with no negative coefficient", () => {
    assert.equal(landingClearanceSign(1, 0, 0), 1);
    assert.equal(landingClearanceSign(0.5, 2, 0.25), 1);
  });

  test("reads a zero sink from its remaining linear factor b3 + b4 u", () => {
    assert.equal(landingClearanceSign(0, -1, 3), -1);
    assert.equal(landingClearanceSign(0, 1, -2), -1);
    assert.equal(landingClearanceSign(0, 0, 0), 0);
    assert.equal(landingClearanceSign(0, 1, -1), 0);
    assert.equal(landingClearanceSign(0, 1, 1), 1);
  });

  test("signs the interior minimum at u = −2 b3 / (3 b4) exactly", () => {
    // 0.25 − 3u² + 4u³ touches zero at u = 1/2.
    assert.equal(landingClearanceSign(0.25, -3, 4), 0);
    // 0.2 − 3u² + 3u³ dips to −0.244 at u = 2/3 while its start is positive.
    assert.equal(landingClearanceSign(0.2, -3, 3), -1);
    // 1 − 3u² + 2.5u³ keeps 0.36 at u = 0.8.
    assert.equal(landingClearanceSign(1, -3, 2.5), 1);
  });

  test("reads the start u = 1 when the minimum lies there", () => {
    assert.equal(landingClearanceSign(1, -3, 2), 0);
    assert.equal(landingClearanceSign(1, -3, 1), -1);
  });
});
