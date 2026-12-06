import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ticksPerFrame } from "./ticksPerFrame";

describe("ticksPerFrame", (): void => {
  test("divides the native rate by the frame rate exactly", (): void => {
    // 90 kHz MPEG clock at 24 fps: 90000 / 24.
    assert.equal(ticksPerFrame([1, 90000], [24, 1]), 3750);
    // NTSC 29.97 fps on a 30 kHz clock: 30000 * 1001 / 30000.
    assert.equal(ticksPerFrame([1, 30000], [30000, 1001]), 1001);
  });

  test("unreduced terms give the reduced result", (): void => {
    assert.equal(ticksPerFrame([2, 180000], [48, 2]), 3750);
  });

  test("a fractional tick returns null", (): void => {
    // 1000 * 1001 / 30000 is not an integer.
    assert.equal(ticksPerFrame([1, 1000], [30000, 1001]), null);
  });

  test("a step beyond the safe integer range returns null", (): void => {
    assert.equal(ticksPerFrame([1, Number.MAX_SAFE_INTEGER], [1, 1]), Number.MAX_SAFE_INTEGER);
    assert.equal(ticksPerFrame([1, Number.MAX_SAFE_INTEGER], [1, 2]), null);
  });
});
