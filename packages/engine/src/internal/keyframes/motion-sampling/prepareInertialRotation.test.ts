import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInertialRotation } from "./prepareInertialRotation";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const QUARTER = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } as const;

describe("prepareInertialRotation", () => {
  // The source turned a quarter about +Y in the step before the cut; the
  // target rests at the identity.
  const blend = prepareInertialRotation([IDENTITY, QUARTER], [IDENTITY, IDENTITY], 1, 1, true);

  test("shows the source at the cut and the target from the decay's end", () => {
    const cut = blend(0, IDENTITY);
    assert.ok(Math.abs(cut.y - Math.SQRT1_2) <= 1e-12 && Math.abs(cut.w - Math.SQRT1_2) <= 1e-12);
    const done = blend(1, QUARTER);
    assert.ok(Math.abs(done.y - Math.SQRT1_2) <= 1e-12 && Math.abs(done.w - Math.SQRT1_2) <= 1e-12);
  });

  test("decays the offset by the quintic fit to its angle and rate", () => {
    // x = v = π/2 about +Y over T = 1: b = 6x and c = -5x, so at s = 1/2 the
    // angle is (1/16)(6 - 5/2) x = (7/32)(π/2).
    const half = blend(0.5, IDENTITY);
    assert.ok(Math.abs(half.y - Math.sin((7 / 32) * (Math.PI / 4))) <= 1e-12);
  });

  test("refuses a step or a duration that is not positive", () => {
    assert.throws(() => prepareInertialRotation([IDENTITY, IDENTITY], [IDENTITY, IDENTITY], 0, 1), {
      message: "Inertialization needs a positive step",
    });
    assert.throws(() => prepareInertialRotation([IDENTITY, IDENTITY], [IDENTITY, IDENTITY], 1, 0), {
      message: "Inertialization needs a positive duration",
    });
  });
});
