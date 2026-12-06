import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { TRUE_PEAK_TAP_COUNT } from "../sound-limiting/TRUE_PEAK_TAP_COUNT";
import { advanceTruePeakRing } from "./advanceTruePeakRing";

describe("advanceTruePeakRing", (): void => {
  test("interpolates a held level to that level once the ring is full", (): void => {
    const ring: Float64Array = new Float64Array(2 * TRUE_PEAK_TAP_COUNT * 2);
    const at: Int32Array = new Int32Array(2);
    let peak: number = 0;
    for (let n: number = 0; n < TRUE_PEAK_TAP_COUNT; ++n) peak = advanceTruePeakRing(ring, at, 1, 0.5);
    assert.ok(Math.abs(peak - 0.5) < 0.01);
    assert.equal(at[0], 0);
    assert.ok(ring.subarray(0, TRUE_PEAK_TAP_COUNT * 2).every((x: number): boolean => x === 0));
  });

  test("mirrors each write so the window stays contiguous and wraps the cursor", (): void => {
    const ring: Float64Array = new Float64Array(TRUE_PEAK_TAP_COUNT * 2);
    const at: Int32Array = new Int32Array([TRUE_PEAK_TAP_COUNT - 1]);
    advanceTruePeakRing(ring, at, 0, 0.25);
    assert.equal(ring[TRUE_PEAK_TAP_COUNT - 1], 0.25);
    assert.equal(ring[2 * TRUE_PEAK_TAP_COUNT - 1], 0.25);
    assert.equal(at[0], 0);
  });
});
