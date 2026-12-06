import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { angular } from "./angular";

describe("angular", () => {
  test("gives zero handles to equal supports", () => {
    assert.deepEqual(
      angular(
        [
          [1, 1, 1],
          [1, 1, 1],
          [1, 1, 1],
        ],
        [1, 1, 1],
      ),
      [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
    );
  });

  test("returns a third of the periodic harmonic-mean PCHIP slope", () => {
    // Supports x = 0, 1, 0, -1 on unit widths: at 1 and -1 the wrapped
    // secants change sign, so the slope is zero; at 0 both secants are
    // +1 or -1, whose Fritsch-Carlson weighted mean is that secant.
    const out = angular(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 0, 0],
        [-1, 0, 0],
      ],
      [1, 1, 1, 1],
    );
    assert.deepEqual(
      out.map((p) => p[0]),
      [1 / 3, 0, -1 / 3, 0],
    );
  });
});
