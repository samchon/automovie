import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitNoiseOctaves } from "./admitNoiseOctaves";

describe("admitNoiseOctaves", () => {
  test("admits one or more octaves with roughness strictly inside (0, 1)", () => {
    assert.doesNotThrow(() => admitNoiseOctaves(1, 0.5));
    assert.doesNotThrow(() => admitNoiseOctaves(8, Number.EPSILON));
  });

  test("refuses no octaves first, then a roughness at either end", () => {
    assert.throws(() => admitNoiseOctaves(0, 2), /octaves/);
    assert.throws(() => admitNoiseOctaves(3, 0), /roughness/);
    assert.throws(() => admitNoiseOctaves(3, 1), /roughness/);
  });
});
