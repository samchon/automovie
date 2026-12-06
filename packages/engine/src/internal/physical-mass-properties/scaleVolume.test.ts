import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { scaleVolume } from "./scaleVolume";

describe("scaleVolume", () => {
  it("multiplies the three scale factors", () => {
    assert.equal(
      scaleVolume({
        translation: { x: 9, y: 9, z: 9 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 2, y: 3, z: 0.5 },
      }),
      3,
    );
  });
});
