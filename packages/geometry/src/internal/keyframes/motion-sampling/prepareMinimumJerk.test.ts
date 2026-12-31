import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareMinimumJerk } from "./prepareMinimumJerk";

describe("prepareMinimumJerk", () => {
  const { profile, share, rate } = prepareMinimumJerk();

  test("matches Flash and Hogan's quintic and its derivatives at closed-form points", () => {
    // s = 10u^3 - 15u^4 + 6u^5, ds = 30u^2(1 - u)^2, dds = 60u(1 - 3u + 2u^2).
    assert.equal(share(0.5), 0.5);
    assert.equal(share(0.25), 53 / 512);
    assert.equal(share(0.75), 1 - 53 / 512);
    assert.equal(rate(0.5), 1.875);
    assert.equal(rate(0.25), 1.0546875);
    assert.deepEqual(profile(0.25), { s: 53 / 512, ds: 1.0546875, dds: 5.625 });
    assert.equal(profile(0.5).dds, 0);
  });

  test("holds an end with no derivatives outside the unit interval", () => {
    assert.deepEqual(profile(-1), { s: 0, ds: 0, dds: 0 });
    assert.deepEqual(profile(1), { s: 1, ds: 0, dds: 0 });
    assert.equal(share(2), 1);
    assert.equal(rate(-0.5), 0);
  });

  test("holds the scalar envelope at both ends", () => {
    assert.equal(share(-Infinity), 0);
    assert.equal(share(Infinity), 1);
    // On the unit interval, 32 ulps at one cover the independently expanded
    // quintic's rounded powers, products and cancellation near its upper end.
    for (const u of [0.9, 0.05, 1, 0.37, 0, 0.9]) {
      const expected: number = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
      assert.ok(Math.abs(share(u) - expected) <= 32 * Number.EPSILON);
    }
  });

  test("stays inside [0, 1] just before the end", () => {
    const last: number = 1 - Number.EPSILON / 2;
    assert.ok(share(last) <= 1);
    const h: number = 1e-6;
    for (const u of [0.1, 0.6, 0.9])
      assert.ok(Math.abs(rate(u) - (share(u + h) - share(u - h)) / (2 * h)) <= 1e-8);
  });

  test("keeps the digits of the slope just before the end", () => {
    // There 1 - u is 2^-53 without rounding, so the slope is 30 * 2^-106 * u^2. The square lies one
    // epsilon below 1, and two products round. The sum 1 - 2u + u^2 has no correct digit left.
    const last: number = 1 - 2 ** -53;
    assert.ok(Math.abs(rate(last) / (30 * 2 ** -106) - 1) <= 4 * Number.EPSILON);
    assert.equal(profile(last).ds, rate(last));
  });
});
