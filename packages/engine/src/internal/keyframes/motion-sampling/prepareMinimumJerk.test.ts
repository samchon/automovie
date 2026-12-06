import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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

  test("stays inside [0, 1] just before the end", () => {
    const last: number = 1 - Number.EPSILON / 2;
    assert.ok(share(last) <= 1);
    const h: number = 1e-6;
    for (const u of [0.1, 0.6, 0.9])
      assert.ok(Math.abs(rate(u) - (share(u + h) - share(u - h)) / (2 * h)) <= 1e-8);
  });
});
