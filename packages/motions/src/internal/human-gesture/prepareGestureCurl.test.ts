import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareGestureCurl } from "./prepareGestureCurl";

describe("prepareGestureCurl", () => {
  test("curls no finger for any kind but the beckon", () => {
    for (const kind of ["wave", "point", "clap"] as const) {
      const curl: (u: number, extent: number) => number = prepareGestureCurl(kind, 2);
      assert.equal(curl(0.25, 1), 0);
    }
  });

  test("opens the beckon at each cycle's ends and curls it most at its middle", () => {
    const curl: (u: number, extent: number) => number = prepareGestureCurl("beckon", 2);
    const peak: number = curl(0.25, 1);
    assert.ok(peak > 0);
    assert.equal(curl(0, 1), 0);
    assert.ok(Math.abs(curl(0.5, 1)) < 1e-12 * peak);
    assert.ok(Math.abs(curl(0.75, 1) - peak) < 1e-12 * peak);
  });

  test("follows a raised cosine: half curled a quarter cycle in", () => {
    const curl: (u: number, extent: number) => number = prepareGestureCurl("beckon", 1);
    assert.ok(Math.abs(curl(0.25, 1) - 0.5 * curl(0.5, 1)) < 1e-12);
  });

  test("scales the curl by the effort extent", () => {
    const curl: (u: number, extent: number) => number = prepareGestureCurl("beckon", 1);
    assert.ok(Math.abs(curl(0.5, 0.5) - 0.5 * curl(0.5, 1)) < 1e-12);
  });
});
