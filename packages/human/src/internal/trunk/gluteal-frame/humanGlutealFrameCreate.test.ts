import type { IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_GLUTEAL_FRAME_TILT } from "./HUMAN_GLUTEAL_FRAME_TILT";
import { humanGlutealFrameCreate } from "./humanGlutealFrameCreate";

test("Gluteal frame points back off the wall, tilted down by its tilt", () => {
  // The wall runs sideways (+Z) at the buttock point: its outward normal on
  // the back is -X.
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanGlutealFrameCreate({
    apex: [-120, 850, 90],
    tangent: [0, 1],
  });
  const c: number = Math.cos(HUMAN_GLUTEAL_FRAME_TILT);
  const s: number = Math.sin(HUMAN_GLUTEAL_FRAME_TILT);
  assert.deepEqual(frame.origin, [-120, 850, 90]);
  const expected: [number, number, number] = [c, -s, 0];
  for (let k: number = 0; k < 3; k++)
    assert.ok(Math.abs(frame.axis[k]! - expected[k]!) < 1e-15);
});

test("Gluteal frame's axis is perpendicular to the wall's tangent", () => {
  const t: [number, number] = [Math.cos(0.4), Math.sin(0.4)];
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanGlutealFrameCreate({
    apex: [0, 0, 0],
    tangent: t,
  });
  assert.ok(Math.abs(frame.axis[0] * t[0] + frame.axis[2] * t[1]) < 1e-15);
  assert.ok(Math.abs(Math.hypot(...frame.axis) - 1) < 1e-15);
  assert.ok(Math.abs(frame.axis[1] + Math.sin(HUMAN_GLUTEAL_FRAME_TILT)) < 1e-15);
});
