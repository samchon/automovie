import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { environmentIntent } from "./environmentIntent";

describe("environmentIntent", (): void => {
  test("reads Radiance HDR as linear and every other image as sRGB", (): void => {
    assert.equal(environmentIntent({ mediaType: "image/vnd.radiance", width: 2, height: 1 }), "linear");
    assert.equal(environmentIntent({ mediaType: "image/png", width: 2, height: 1 }), "srgb");
  });
});
