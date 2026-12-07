import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { peakDecibels } from "./peakDecibels";

describe("peakDecibels", (): void => {
  test("converts a linear peak to dBTP", (): void => {
    assert.equal(peakDecibels(1), 0);
    assert.equal(peakDecibels(0.1), -20);
    assert.ok(Math.abs(peakDecibels(0.5)! + 6.020599913279624) < 1e-12);
  });

  test("gives no reading for digital silence", (): void => {
    assert.equal(peakDecibels(0), null);
  });
});
