import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { estimateProductionFilmFrame } from "./estimateProductionFilmFrame";

describe("estimateProductionFilmFrame", () => {
  const rate = { numerator: 30000, denominator: 1001 };

  test("rounds seconds times the exact rate by the given rounding", () => {
    // 1 s at 30000/1001 fps is 29.97 frames.
    assert.equal(estimateProductionFilmFrame(1, rate, Math.floor), 29);
    assert.equal(estimateProductionFilmFrame(1, rate, Math.ceil), 30);
  });

  test("clamps negative seconds to frame 0", () => {
    assert.equal(estimateProductionFilmFrame(-5, rate, Math.floor), 0);
  });

  test("refuses a frame too large to step past exactly", () => {
    assert.equal(estimateProductionFilmFrame(Number.MAX_SAFE_INTEGER, { numerator: 1, denominator: 1 }, Math.floor), null);
    assert.equal(
      estimateProductionFilmFrame(Number.MAX_SAFE_INTEGER - 2, { numerator: 1, denominator: 1 }, Math.floor),
      Number.MAX_SAFE_INTEGER - 2,
    );
  });
});
