import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weightQuadrupedSwingChord } from "./weightQuadrupedSwingChord";

describe("weightQuadrupedSwingChord", (): void => {
  test("is nil at both ends and one mid-swing", (): void => {
    assert.equal(weightQuadrupedSwingChord(0), 0);
    assert.ok(Math.abs(weightQuadrupedSwingChord(1)) < 1e-15);
    assert.equal(weightQuadrupedSwingChord(0.5), 1);
  });

  test("follows 1 - (1 - sin(pi s))^2 and is symmetric about mid-swing", (): void => {
    // sin(pi/6) = 1/2 gives 1 - 1/4.
    assert.ok(Math.abs(weightQuadrupedSwingChord(1 / 6) - 0.75) < 1e-15);
    for (const amount of [0.1, 0.25, 0.4])
      assert.ok(
        Math.abs(
          weightQuadrupedSwingChord(amount) - weightQuadrupedSwingChord(1 - amount),
        ) < 1e-15,
        String(amount),
      );
  });

  test("clamps shares outside the swing to its ends", (): void => {
    assert.equal(weightQuadrupedSwingChord(-0.5), 0);
    assert.equal(weightQuadrupedSwingChord(2), weightQuadrupedSwingChord(1));
  });
});
